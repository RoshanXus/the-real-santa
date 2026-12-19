import { BedrockRuntimeClient, ConverseCommand, type ContentBlock } from '@aws-sdk/client-bedrock-runtime';
// @ts-ignore -- plain JS shared with the app
import { CATEGORIES, CONDITIONS } from '../../../src/data.js';

// Two steps, so a slow web search never costs the whole answer:
// 1. Look: Nova reads the photo and says what the gift is (and a rough value, in case step 2 fails).
// 2. Search: Nova with web grounding looks up its price in India and its weight, citing the pages it used.
// Web grounding runs only in US regions, so Bedrock is called in us-east-1. The photo is sent, not stored.
const brt = new BedrockRuntimeClient({ region: process.env.SCOUT_REGION ?? 'us-east-1' });
const MODEL = process.env.SCOUT_MODEL ?? 'us.amazon.nova-2-lite-v1:0';
const BUDGET_MS = 26_000; // AppSync gives up at 30 s

type Scout = {
  title: string; category: string; condition: string; lo: number; hi: number;
  weightKg: number | null; priced: 'web' | 'estimate'; sources: { title: string; url: string }[];
};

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

export const handler = async (event: { arguments: { image: string } }): Promise<string> => {
  const started = Date.now();
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(event.arguments.image ?? '');
  if (!m) fail('Send a JPEG, PNG or WebP photo.');
  const bytes = Buffer.from(m![2], 'base64');
  if (bytes.length > 1_500_000) fail('That photo is too big. Try a smaller one.');

  const seen = await look(bytes, m![1] as 'jpeg' | 'png' | 'webp');
  const title = String(seen.title ?? '').trim().slice(0, 80);
  if (!title) fail("Couldn't spot a gift in that photo. Try one with the gift in the middle.");

  const result: Scout = {
    title,
    category: pick(seen.category, CATEGORIES, 'other'),
    condition: pick(seen.condition, CONDITIONS, 'Like new'),
    lo: num(seen.lo), hi: num(seen.hi),
    weightKg: Number(seen.weightKg) > 0 ? Math.round(Number(seen.weightKg) * 10) / 10 : null,
    priced: 'estimate', sources: [],
  };

  // The web search gets what's left of the time budget; if it's slow or fails, the photo estimate stands.
  const left = BUDGET_MS - (Date.now() - started);
  if (left > 4000) {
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
