// Naming a gift from what Amazon Rekognition (and Textract) saw in its photo: no AI model, just their labels and the
// text printed on the box. Kept apart from the AWS calls so it can be tested with recorded answers.
import type { DetectLabelsCommandOutput, DetectTextCommandOutput } from '@aws-sdk/client-rekognition';
import type { DetectDocumentTextCommandOutput } from '@aws-sdk/client-textract';
import { brandOf, kindOf } from './vocab.ts';

// Labels that describe the scene or a broad family, never the gift itself.
export const NOT_ITEM = /^(product|box|indoors|electronics|device|electrical device|appliance|machine|furniture|text|cardboard|carton|package|package delivery|packaging and labeling|label|white background|person|people|human|animal|bird|flying|art|beverage|coffee|food|weapon|gun|transportation|vehicle|aircraft|bottle|shaker|poster|advertisement|page|paper|qr code|disk|first aid|logo|symbol|trademark|business card|id cards|document|menu|flyer|brochure|red|maroon|crimson|blue|navy blue|green|yellow|orange|purple|violet|pink|magenta|brown|black|white|grey|gray|beige|cyan|turquoise|gold|silver|color|colour)$/i; // colours describe a gift, never name it
// Rekognition's word → what someone would call it in a listing.
const VESSEL = /^(cooking pan|frying pan|pan|pot|cooking pot|bowl|plate|cup|jar|bottle|container|dish|tray|lid)$/i;
const RENAME: Record<string, string> = {
  joystick: 'Game controller', propeller: 'Drone', helicopter: 'Drone', cup: 'Mug', 'coffee cup': 'Coffee mug', cookware: 'Cooking pot',
};

// Printed on a box but never the product's name.
export const NOT_NAME = /(mrp|price|\brs\.?\s?\d|₹|made in|manufactured|marketed|net qty|quantity|warranty|guarantee|www\.|\.com\b|\.in\b|customer care|\bbatch\b|\bmfg\b|expiry|barcode|\bisi\b|\bbis\b|certified|approved|\d{6,}|^new!?$|^new\b|\bbest\b|\boffer\b|\bfree\b|fragile|handle with care|this side up|keep dry|\bcontact\b|\bscan\b|trusted|crafted|capacity|\bproduct\b|microwave safe|dishwasher safe|bpa free|food grade|leak ?proof|100% |\bsafe\b)/i;
const SIZE = /\b\d+(\.\d+)?\s?(l|ltr|litre|liter|litres|ml|kg|g|w|watt|gb|tb|inch|in|pcs|pieces|piece)\b/i;
// "PRESTIGE" → "Prestige"; leaves mixed case such as "boAt" alone.
const tidy = (t: string) => t.replace(/\s+/g, ' ').trim().split(' ')
  .map((w) => (w.length > 3 && w === w.toUpperCase() && /[A-Z]/.test(w) ? w[0] + w.slice(1).toLowerCase() : w)).join(' ');

export function nameFrom(
  out: Pick<DetectLabelsCommandOutput, 'Labels'>,
  txt: Pick<DetectTextCommandOutput, 'TextDetections'> | null,
  doc: Pick<DetectDocumentTextCommandOutput, 'Blocks'> | null,
) {
  const labels = (out.Labels ?? []).filter((l) => l.Name && !NOT_ITEM.test(l.Name));
  const parents = new Set((out.Labels ?? []).flatMap((l) => (l.Parents ?? []).map((p) => p.Name)));
  const leaf = (l: { Name?: string }) => !parents.has(l.Name);
  // The most specific thing it saw that is a kind of gift we know, else the most specific thing at all.
  // A product ("Cooker", "Kettle") beats a plain vessel ("Cooking Pan", "Pot", "Bowl") seen in the same photo:
  // Rekognition often adds the vessel for anything round and metal, and ranks it higher.
  const isProduct = (l: { Name?: string }) => kindOf(l.Name!) && leaf(l) && !VESSEL.test(l.Name!);
  const best = labels.find(isProduct) ?? labels.find((l) => kindOf(l.Name!) && leaf(l)) ?? labels.find((l) => kindOf(l.Name!)) ?? labels.find(leaf) ?? labels[0];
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
  // Other things Rekognition saw, most specific first: offered as suggestions to tap, never filled in by themselves.
  const sentence = (n: string) => { const r = RENAME[n.toLowerCase()] ?? n; return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase(); };
  const seenAlso = [...new Set([...labels.filter(leaf), ...labels].map((l) => sentence(l.Name!)))].slice(0, 4);
  return { title: title.slice(0, 80), category, words, labels: seenAlso };
}
