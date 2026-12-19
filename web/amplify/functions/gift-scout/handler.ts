import { BedrockRuntimeClient, ConverseCommand, type ContentBlock } from '@aws-sdk/client-bedrock-runtime';
import { DetectLabelsCommand, DetectTextCommand, RekognitionClient } from '@aws-sdk/client-rekognition';
import { DetectDocumentTextCommand, TextractClient } from '@aws-sdk/client-textract';
// @ts-ignore -- plain JS shared with the app
import { CATEGORIES, CONDITIONS } from '../../../src/data.js';
import { brandOf, kindOf } from './vocab';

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
};

// Labels that describe the scene or a broad family, never the gift itself.
const NOT_ITEM = /^(product|box|indoors|electronics|device|electrical device|appliance|machine|furniture|text|cardboard|carton|package|package delivery|packaging and labeling|label|white background|person|people|human|animal|bird|flying|art|beverage|coffee|food|weapon|gun|transportation|vehicle|aircraft|bottle|shaker|poster|advertisement|page|paper|qr code|disk|first aid|logo|symbol|trademark|business card|id cards|document|menu|flyer|brochure)$/i;
// Rekognition's word → what someone would call it in a listing.
const RENAME: Record<string, string> = {
  joystick: 'Game controller', propeller: 'Drone', helicopter: 'Drone', cup: 'Mug', 'coffee cup': 'Coffee mug', cookware: 'Cooking pot',
};

// Printed on a box but never the product's name.
const NOT_NAME = /(mrp|price|\brs\.?\s?\d|₹|made in|manufactured|marketed|net qty|quantity|warranty|guarantee|www\.|\.com\b|\.in\b|customer care|\bbatch\b|\bmfg\b|expiry|barcode|\bisi\b|\bbis\b|certified|approved|\d{6,}|^new!?$|^new\b|\bbest\b|\boffer\b|\bfree\b|fragile|handle with care|this side up|keep dry|\bcontact\b|\bscan\b|trusted|crafted|capacity|\bproduct\b|microwave safe|dishwasher safe|bpa free|food grade|leak ?proof|100% |\bsafe\b)/i;
const SIZE = /\b\d+(\.\d+)?\s?(l|ltr|litre|liter|litres|ml|kg|g|w|watt|gb|tb|inch|in|pcs|pieces|piece)\b/i;
// "PRESTIGE" → "Prestige"; leaves mixed case such as "boAt" alone.
const tidy = (t: string) => t.replace(/\s+/g, ' ').trim().split(' ')
  .map((w) => (w.length > 3 && w === w.toUpperCase() && /[A-Z]/.test(w) ? w[0] + w.slice(1).toLowerCase() : w)).join(' ');

async function rekLook(bytes: Uint8Array) {
  const [out, txt, doc] = await Promise.all([
    rek.send(new DetectLabelsCommand({ Image: { Bytes: bytes }, MaxLabels: 20, MinConfidence: 60 })),
    rek.send(new DetectTextCommand({ Image: { Bytes: bytes } })).catch(() => null),
    textract.send(new DetectDocumentTextCommand({ Document: { Bytes: bytes } })).catch((e) => { console.warn('Textract skipped:', e.message); return null; }),
  ]);
  const labels = (out.Labels ?? []).filter((l) => l.Name && !NOT_ITEM.test(l.Name));
  const parents = new Set((out.Labels ?? []).flatMap((l) => (l.Parents ?? []).map((p) => p.Name)));
  const leaf = (l: { Name?: string }) => !parents.has(l.Name);
  // The most specific thing it saw that is a kind of gift we know, else the most specific thing at all.
  const best = labels.find((l) => kindOf(l.Name!) && leaf(l)) ?? labels.find((l) => kindOf(l.Name!)) ?? labels.find(leaf) ?? labels[0];
  const name = best?.Name ?? '';
  let seen = RENAME[name.toLowerCase()] ?? name;
  seen = seen.charAt(0).toUpperCase() + seen.slice(1).toLowerCase(); // sentence case, like the listings

  // Most gifts are photographed in their box: read what's printed on it. The biggest lines are the brand and the
  // product's name; a line naming a kind of gift ("Pressure Cooker") is the product; a size ("3 Litre") is kept.
  const key = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
  type Line = { text: string; conf: number; h: number; top: number; left: number };
  const box = (b?: { Height?: number; Top?: number; Left?: number }) => ({ h: b?.Height ?? 0, top: b?.Top ?? 0, left: b?.Left ?? 0 });
  const all: Line[] = [
    ...(txt?.TextDetections ?? []).filter((t) => t.Type === 'LINE')
      .map((t) => ({ text: t.DetectedText ?? '', conf: t.Confidence ?? 0, ...box(t.Geometry?.BoundingBox) })),
    ...(doc?.Blocks ?? []).filter((b) => b.BlockType === 'LINE')
      .map((b) => ({ text: b.Text ?? '', conf: b.Confidence ?? 0, ...box(b.Geometry?.BoundingBox) })),
  ];
  // The same line read by both services counts once (the bigger reading wins).
  const merged = new Map<string, Line>();
  for (const l of all) {
    if (l.conf < 80 || !/[a-z]{3}/i.test(l.text)) continue;
    const k = key(l.text);
    const had = merged.get(k);
    const text = tidy(l.text);
    if (!had) { merged.set(k, { ...l, text }); continue; }
    // Keep the bigger reading's place, and the spelling without a stray space ("Ultimate", not "UL Timate").
    const better = had.h >= l.h ? had : { ...l, text };
    const spaces = (t: string) => t.split(' ').length;
    merged.set(k, { ...better, text: spaces(text) < spaces(had.text) ? text : had.text });
  }
  const readable = [...merged.values()].filter((l) => l.text.length <= 40 && !NOT_NAME.test(l.text)).sort((a, b) => b.h - a.h);
  const lines = readable.slice(0, 8);
  console.log('box text:', lines.map((l) => l.text).join(' | '), `(rek ${txt?.TextDetections?.length ?? 0}, textract ${doc?.Blocks?.length ?? 0})`, '· labels:', labels.slice(0, 6).map((l) => l.Name).join(', '));
  const product = lines.find((l) => kindOf(l.text));
  // Brand and model: the biggest short lines, once each ("UL Timate" and "Ultimate" are the same word), in reading order.
  // With a product line found, only the brand; without one, a model name too ("Prestige Popular").
  const names: typeof lines = [];
  for (const l of lines) {
    if (l === product || SIZE.test(l.text) || l.text.split(' ').length > 2) continue;
    const twin = names.findIndex((n) => key(n.text) === key(l.text));
    if (twin >= 0) { if (!l.text.includes(' ') && names[twin].text.includes(' ')) names[twin] = l; continue; }
    if (product && product.text.toLowerCase().includes(l.text.toLowerCase())) continue;
    names.push(l);
  }
  const byPlace = (a: Line, b: Line) => (Math.abs(a.top - b.top) < 0.15 ? a.left - b.left : a.top - b.top);
  // A brand we know, read on one line or split over two ("ANT" + "Esports"), always goes first.
  let known: string | undefined;
  const usedUp = new Set<Line>();
  for (const l of readable.slice(0, 10)) { const b = brandOf(l.text); if (b) { known = b; usedUp.add(l); break; } }
  if (!known) {
    const top = readable.slice(0, 6);
    for (const a of top) for (const b of top) {
      if (known || a === b) continue;
      const hit = brandOf(`${a.text} ${b.text}`);
      if (hit) { known = hit; usedUp.add(a); usedUp.add(b); }
    }
  }
  let brand: { text: string } | undefined;
  if (known) {
    const model = product ? undefined : names.find((n) => !usedUp.has(n) && brandOf(n.text) !== known);
    brand = { text: model ? `${known} ${model.text}` : known };
  } else {
    // No known brand: the biggest short lines, in reading order. With a product line, only one; else a model too.
    const picked = names.slice(0, product ? 1 : 2).sort(byPlace);
    brand = picked.length ? { text: picked.map((n) => n.text).join(' ') } : undefined;
  }
  const size = all.map((t) => t.text).find((t) => t.length <= 20 && SIZE.test(t))?.match(SIZE)?.[0]?.toLowerCase().replace(/(\d)\s?(w|watt|gb|tb)$/, (_, d, u) => `${d}${u.toUpperCase()}`);
  let title = seen;
  if (product) title = brand && !product.text.toLowerCase().includes(brand.text.toLowerCase()) ? `${brand.text} ${product.text}` : product.text;
  else if (brand && seen) title = `${brand.text} ${seen.toLowerCase()}`;
  else if (brand) title = brand.text;
  if (size && !title.toLowerCase().includes(size.toLowerCase())) title += `, ${size}`;
  const category = kindOf(product?.text ?? '') ?? kindOf(name) ?? labels.map((l) => kindOf(l.Name!)).find(Boolean) ?? 'other';
  const words = [...new Set(readable.slice(0, 10).map((l) => l.text))];
  return { title: title.slice(0, 80), category, words };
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

export const handler = async (event: { arguments: { image: string } }): Promise<string> => {
  const started = Date.now();
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(event.arguments.image ?? '');
  if (!m) fail('Send a JPEG, PNG or WebP photo.');
  const bytes = Buffer.from(m![2], 'base64');
  if (bytes.length > 1_500_000) fail('That photo is too big. Try a smaller one.');

  let seen: Record<string, unknown>;
  let via: Scout['via'] = 'bedrock';
  try {
    seen = await look(bytes, m![1] as 'jpeg' | 'png' | 'webp');
  } catch (e) {
    if (!blocked(e) || m![1] === 'webp') throw e; // Rekognition reads JPEG and PNG only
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
