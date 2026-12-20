import { BedrockRuntimeClient, ConverseCommand, type ContentBlock } from '@aws-sdk/client-bedrock-runtime';
import { DetectLabelsCommand, DetectModerationLabelsCommand, DetectTextCommand, RekognitionClient } from '@aws-sdk/client-rekognition';
import { DetectDocumentTextCommand, TextractClient } from '@aws-sdk/client-textract';
// @ts-ignore -- plain JS shared with the app
import { CATEGORIES, CONDITIONS } from '../../../src/data.js';
import { nameFrom } from './naming.ts';

// Two steps, so a slow web search never costs the whole answer:
// 1. Look: Nova reads the photo and says what the gift is (and a rough value, in case step 2 fails).
// 2. Search: Nova with web grounding looks up its price in India and its weight, citing the pages it used.
// Web grounding runs only in US regions, so Bedrock is called in us-east-1. The photo is sent, not stored.
const brt = new BedrockRuntimeClient({ region: process.env.SCOUT_REGION ?? 'us-east-1' });
const MODEL = process.env.SCOUT_MODEL ?? 'us.amazon.nova-2-lite-v1:0';
const BUDGET_MS = 26_000; // AppSync gives up at 30 s
// If Bedrock is unavailable (this account is still waiting for Bedrock access), Amazon Rekognition names the gift
// instead: no price or weight then, the lister fills those in.
const rek = new RekognitionClient({});
// Amazon Textract reads printed text more thoroughly than Rekognition: both run, and their lines are merged.
const textract = new TextractClient({});

type Scout = {
  title: string; category: string; condition: string | null; lo: number; hi: number;
  weightKg: number | null; priced: 'web' | 'estimate' | 'none'; sources: { title: string; url: string }[];
  via: 'bedrock' | 'rekognition'; words: string[]; // words read off the box, for the lister to tap into the title
  labels: string[]; // other things the photo looked like (Rekognition), also offered to tap
};

async function rekLook(bytes: Uint8Array) {
  const [out, txt, doc] = await Promise.all([
    rek.send(new DetectLabelsCommand({ Image: { Bytes: bytes }, MaxLabels: 20, MinConfidence: 60 })),
    rek.send(new DetectTextCommand({ Image: { Bytes: bytes } })).catch(() => null),
    textract.send(new DetectDocumentTextCommand({ Document: { Bytes: bytes } })).catch((e) => { console.warn('Textract skipped:', e.message); return null; }),
  ]);
  return nameFrom(out, txt, doc);
}

// Bedrock refuses every call until the account is allowed to use it.
const blocked = (e: unknown) => /not allowed|AccessDenied|not authorized|ValidationException/i.test(`${(e as Error).name} ${(e as Error).message}`);

const fail = (msg: string): never => { throw new Error(msg); };

// The model's text, with any JSON object in it parsed. Grounded answers also carry citations: their URLs are the sources.
function read(content: ContentBlock[] = []) {
  let text = '';
  const sources = new Map<string, string>();
  const walk = (v: unknown) => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) return v.forEach(walk);
    const o = v as Record<string, unknown>;
    if (typeof o.url === 'string' && /^https?:\/\//.test(o.url)) sources.set(o.url, typeof o.domain === 'string' ? o.domain : new URL(o.url).hostname);
    Object.values(o).forEach(walk);
  };
  for (const b of content) {
    if (b.text) text += b.text;
    const cited = (b as { citationsContent?: { content?: { text?: string }[]; citations?: unknown[] } }).citationsContent;
    if (cited) {
      text += (cited.content ?? []).map((c) => c.text ?? '').join('');
      walk(cited.citations);
    }
  }
  const m = text.match(/\{[\s\S]*\}/);
  let json: Record<string, unknown> = {};
  try { json = m ? JSON.parse(m[0]) : {}; } catch { /* the caller falls back */ }
  return { json, sources: [...sources].slice(0, 3).map(([url, title]) => ({ url, title: title.replace(/^www\./, '') })) };
}

const num = (v: unknown) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; };
const pick = (v: unknown, from: readonly string[], dflt: string) =>
  from.find((c) => c.toLowerCase() === String(v ?? '').toLowerCase()) ?? dflt;

async function look(bytes: Uint8Array, format: 'jpeg' | 'png' | 'webp') {
  const out = await brt.send(new ConverseCommand({
    modelId: MODEL,
    system: [{ text: 'You help people in India list unwanted gifts for swapping. Reply with one JSON object only.' }],
    messages: [{
      role: 'user',
      content: [
        { image: { format, source: { bytes } } },
        { text: `What gift is in this photo? Reply as JSON:
{"title": short name a buyer would search, with brand and size if visible (e.g. "Prestige pressure cooker, 3 litre"),
 "search": the best web search query to find its price in India,
 "category": one of ${JSON.stringify(CATEGORIES)},
 "condition": one of ${JSON.stringify(CONDITIONS)} (Unopened only if it is sealed in its box),
 "lo": rough low price in INR new, "hi": rough high price in INR new,
 "weightKg": rough shipping weight in kg}
If there is no gift in the photo, reply {"title": ""}.` },
      ],
    }],
    inferenceConfig: { maxTokens: 300, temperature: 0.2 },
  }));
  return read(out.output?.message?.content).json;
}

async function search(query: string, signal: AbortSignal) {
  const out = await brt.send(new ConverseCommand({
    modelId: MODEL,
    messages: [{
      role: 'user',
      content: [{ text: `Search the web for the current price in India (INR) of: ${query}. Prefer amazon.in, flipkart.com and the brand's own site. Also find its weight in kg.
Reply with one JSON object only: {"lo": lowest current price in INR, "hi": highest current price in INR, "weightKg": weight in kg or null}` }],
    }],
    toolConfig: { tools: [{ systemTool: { name: 'nova_grounding' } }] } as never,
    inferenceConfig: { maxTokens: 400, temperature: 0 },
  }), { abortSignal: signal });
  return read(out.output?.message?.content);
}

// Each lookup costs money, so one person gets a few a minute and a day's worth per hour. Counted per function
// instance: a cheap brake, not a quota (the app only calls it once per photo added).
const PER_MINUTE = 6, PER_HOUR = 40;
const calls = new Map<string, number[]>();
export function throttle(who: string) {
  const now = Date.now();
  const recent = (calls.get(who) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.filter((t) => now - t < 60_000).length >= PER_MINUTE || recent.length >= PER_HOUR) {
    fail('Too many photos at once. Wait a minute and try again.');
  }
  calls.set(who, [...recent, now]);
}

// A photo that isn't fit for a family gift-swap site (nudity, violence, drugs, hate symbols) can't be listed.
// Rekognition's moderation labels, top-level categories only, at high confidence.
const UNSAFE = /^(explicit|explicit nudity|non-explicit nudity of intimate parts and kissing|violence|visually disturbing|drugs & tobacco|drugs|hate symbols|rude gestures|gambling)$/i;
async function moderate(bytes: Uint8Array) {
  const out = await rek.send(new DetectModerationLabelsCommand({ Image: { Bytes: bytes }, MinConfidence: 80 }));
  const bad = (out.ModerationLabels ?? []).find((l) => UNSAFE.test(l.ParentName || l.Name || ''));
  if (bad) {
    console.warn('photo refused:', bad.Name, Math.round(bad.Confidence ?? 0));
    fail("This photo can't be listed. Choose a photo of just the gift.");
  }
}

// What the file really is, from its first bytes: the label in the data URL is only a claim.
export const kindOfImage = (b: Buffer) =>
  b[0] === 0xff && b[1] === 0xd8 ? 'jpeg' : b.subarray(0, 4).toString('hex') === '89504e47' ? 'png' : null;

export const handler = async (event: { arguments: { image: string }; identity?: { sub?: string } }): Promise<string> => {
  const started = Date.now();
  throttle(event.identity?.sub ?? 'unknown');
  const m = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(event.arguments.image ?? '');
  if (!m) fail('Send a JPEG or PNG photo.');
  const bytes = Buffer.from(m![2], 'base64');
  if (bytes.length > 750_000) fail('That photo is too big. Try a smaller one.'); // AppSync takes about 1 MB of text
  if (kindOfImage(bytes) !== m![1]) fail('That file is not a photo.');
  await moderate(bytes);

  let seen: Record<string, unknown>;
  let via: Scout['via'] = 'bedrock';
  try {
    seen = await look(bytes, m![1] as 'jpeg' | 'png');
  } catch (e) {
    if (!blocked(e)) throw e;
    console.warn('Bedrock unavailable, using Rekognition:', (e as Error).name, (e as Error).message);
    console.warn('Bedrock unavailable, using Rekognition:', (e as Error).message);
    seen = await rekLook(bytes);
    via = 'rekognition';
  }
  const title = String(seen.title ?? '').trim().slice(0, 80);
  if (!title) fail("Couldn't spot a gift in that photo. Try one with the gift in the middle.");

  const result: Scout = {
    title,
    category: pick(seen.category, CATEGORIES, 'other'),
    condition: seen.condition ? pick(seen.condition, CONDITIONS, 'Like new') : null,
    lo: num(seen.lo), hi: num(seen.hi),
    weightKg: Number(seen.weightKg) > 0 ? Math.round(Number(seen.weightKg) * 10) / 10 : null,
    priced: via === 'bedrock' ? 'estimate' : 'none', sources: [], via,
    words: Array.isArray(seen.words) ? (seen.words as string[]) : [],
    labels: Array.isArray(seen.labels) ? (seen.labels as string[]) : [],
  };

  // The web search gets what's left of the time budget; if it's slow or fails, the photo estimate stands.
  const left = BUDGET_MS - (Date.now() - started);
  if (via === 'bedrock' && left > 4000) {
    try {
      const found = await search(String(seen.search || title), AbortSignal.timeout(left));
      const lo = num(found.json.lo), hi = num(found.json.hi);
      if (lo || hi) {
        result.lo = lo || hi; result.hi = Math.max(hi, lo);
        result.priced = found.sources.length ? 'web' : 'estimate';
        result.sources = found.sources;
      }
      if (Number(found.json.weightKg) > 0) result.weightKg = Math.round(Number(found.json.weightKg) * 10) / 10;
    } catch (e) {
      console.warn('web search skipped:', (e as Error).message);
    }
  }
  if (result.lo > result.hi) [result.lo, result.hi] = [result.hi, result.lo];
  return JSON.stringify(result);
};
