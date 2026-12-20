// Retrieval for "Ask Santa": BM25 over the FAQ answers and swap steps, with a few synonyms, since people ask about
// "money back" when the FAQ says "deposit" and "refund". Small enough to rank in memory on every call.
// @ts-ignore -- plain JS shared with the FAQ page
import { QA, STEPS } from '../../../src/pages/faq-data.js';

export type Passage = { id: string; q: string; a: string };
export const PASSAGES: Passage[] = [...QA, ...STEPS].map(({ id, q, a }: Passage) => ({ id, q, a }));

// "have", "here" and greetings carry no topic: "I have a tumbler, can I get a swap here?" must not match "Only swaps have deposits".
// "work" too: "how do deposits work" is about deposits, not "How does a swap work".
const STOP = new Set('a an and any are be but by can do does for from got had has have hello here hey hi i if in is it its just me my of on or please so some that the then there they this to was we will with work works you your'.split(' '));
// Words people use → the words the answers use.
const SYNONYMS: Record<string, string[]> = {
  money: ['deposit', 'refund', 'pay'], cash: ['deposit', 'pay'], back: ['refund', 'return'], refund: ['back', 'deposit'],
  broken: ['wrong', 'problem', 'damaged'], damaged: ['wrong', 'problem', 'break'], fake: ['wrong', 'cheat', 'pretend'],
  scam: ['cheat', 'keep', 'deposit'], cheat: ['cheater', 'deposit', 'keep'], steal: ['keep', 'cheat'],
  lost: ['lose', 'courier'], delivery: ['courier', 'pickup', 'parcel'], ship: ['courier', 'parcel'], shipping: ['courier'],
  safe: ['safety', 'deposit', 'address'], address: ['courier', 'pin'], cancel: ['refund', 'pickup'], card: ['payment', 'pay'],
  upi: ['pay', 'refund'], login: ['sign'], signup: ['sign'], account: ['sign', 'email'], free: ['giveaway', 'deposit'],
  trade: ['swap'], exchange: ['swap'], barter: ['swap'], sell: ['swap', 'list'], own: ['swap', 'list'], item: ['gift'], stuff: ['gift'],
  long: ['days', 'hours'], slow: ['days', 'working', 'when'], quick: ['days', 'when'], time: ['days', 'hours'], days: ['working'], photo: ['picture', 'packing'], cost: ['pay', 'price', 'fee'],
};

// Question words say what kind of answer is wanted (when, where, who), but alone they match anything.
const QWORDS = new Set(['when', 'where', 'who', 'why', 'how', 'what', 'which']);

// A light stemmer: "sees" and "see" must meet, "refunds" and "refund", "picked" and "pick".
const stem = (w: string) => {
  if (w.length <= 3) return w;
  if (/(sses|xes|zes|ches|shes)$/.test(w)) return w.slice(0, -2);
  if (/ies$/.test(w)) return `${w.slice(0, -3)}y`;
  if (/ing$/.test(w) && w.length > 5) return w.slice(0, -3);
  if (/ed$/.test(w) && w.length > 4) return w.slice(0, -2);
  if (/s$/.test(w) && !/ss$/.test(w)) return w.slice(0, -1);
  return w;
};
export const tokens = (text: string) =>
  text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9₹ ]+/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map(stem);

const docs = PASSAGES.map((p) => tokens(`${p.q} ${p.q} ${p.a}`)); // the question counts twice: it says what the passage is about
// A word in an entry's own title is the strongest sign: "deposit" is in many answers, but "What is a deposit?" is about it.
const titles = PASSAGES.map((p) => new Set(tokens(p.q).filter((t) => !QWORDS.has(t))));
const avgLen = docs.reduce((n, d) => n + d.length, 0) / docs.length;
const df = new Map<string, number>();
for (const d of docs) for (const t of new Set(d)) df.set(t, (df.get(t) ?? 0) + 1);
const idf = (t: string) => Math.log(1 + (docs.length - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));

// The passages that best answer a question, best first, with their scores. Nothing if nothing matches.
export function retrieve(question: string, k = 3) {
  const words = tokens(question);
  const query = [...words, ...words.flatMap((w) => (SYNONYMS[w] ?? []).map(stem))];
  // A synonym counts half; a question word (how, what) a quarter, so "how" in many titles can't outrank the topic.
  const weight = (t: string) => (QWORDS.has(t) ? 0.25 : words.includes(t) ? 1 : 0.5);
  const k1 = 1.4, b = 0.75;
  return docs
    .map((d, i) => {
      let score = 0;
      let topical = false;
      let inTitle = 0;
      for (const t of new Set(query)) {
        const f = d.filter((x) => x === t).length;
        if (!f) continue;
        score += weight(t) * idf(t) * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.length / avgLen));
        if (!QWORDS.has(t)) topical = true;
        if (titles[i].has(t)) inTitle += weight(t);
      }
      // Scaled by how much of the title the question covers: all of "What is a deposit?", a quarter of "Do free gifts need a deposit?".
      if (titles[i].size) score += 3 * inTitle / titles[i].size;
      return { ...PASSAGES[i], score: topical ? score : 0 };
    })
    .filter((p) => p.score > 1)
    .sort((x, y) => y.score - x.score)
    .slice(0, k);
}
