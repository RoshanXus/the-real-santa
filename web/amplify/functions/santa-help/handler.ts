import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { retrieve } from './retrieve.ts';
// @ts-ignore -- plain JS shared with the FAQ page
import { EMAIL } from '../../../src/pages/faq-data.js';

// "Ask Santa", a RAG agent over our own FAQ and swap steps:
// 1. Retrieve: the passages that best match the question (retrieve.ts).
// 2. Generate: Amazon Nova 2 Lite writes a short answer using only those passages, and says which it used.
// Until Bedrock is allowed on this account, the best-matching FAQ answer is returned as it is (mode 'search').
const brt = new BedrockRuntimeClient({ region: process.env.HELP_REGION ?? 'us-east-1' });
const MODEL = process.env.HELP_MODEL ?? 'us.amazon.nova-2-lite-v1:0';

type Answer = { answer: string; sources: { id: string; q: string }[]; mode: 'ai' | 'search' | 'none' };

// Anyone can ask, signed in or not, so each visitor gets a few questions a minute (per function instance).
const calls = new Map<string, number[]>();
export function throttle(who: string) {
  const now = Date.now();
  const recent = (calls.get(who) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 8) throw new Error('Too many questions at once. Wait a minute and ask again.');
  calls.set(who, [...recent, now]);
}

const blocked = (e: unknown) => /not allowed|AccessDenied|not authorized|ValidationException|subscription/i.test(`${(e as Error).name} ${(e as Error).message}`);

export const handler = async (event: { arguments: { question: string }; identity?: { sub?: string; cognitoIdentityId?: string } }): Promise<string> => {
  throttle(event.identity?.cognitoIdentityId ?? event.identity?.sub ?? 'anon');
  const question = String(event.arguments.question ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (question.length < 3) throw new Error('Ask a question, like "When do I get my deposit back?"');

  const found = retrieve(question);
  const reply = (r: Answer) => JSON.stringify(r);
  if (!found.length) {
    return reply({ answer: `I couldn't find that in our answers. Write to ${EMAIL} and a person will help.`, sources: [], mode: 'none' });
  }
  const sources = found.map(({ id, q }) => ({ id, q }));

  try {
    const passages = found.map((p, i) => `[${i + 1}] ${p.q}\n${p.a}`).join('\n\n');
    const out = await brt.send(new ConverseCommand({
      modelId: MODEL,
      system: [{ text: `You are Santa's helper on The Real Santa, a site in India for swapping unwanted gifts. Answer the user's question in at most three short, plain sentences a ten-year-old can follow, using ONLY the numbered passages. If they don't answer it, say you're not sure and suggest writing to ${EMAIL}. Don't invent rules, numbers or promises. End with the passage numbers you used, like [1].` }],
      messages: [{ role: 'user', content: [{ text: `Passages:\n${passages}\n\nQuestion: ${question}` }] }],
      inferenceConfig: { maxTokens: 220, temperature: 0.2 },
    }));
    const text = (out.output?.message?.content ?? []).map((c) => c.text ?? '').join('').trim();
    const used = [...text.matchAll(/\[(\d)\]/g)].map((m) => Number(m[1]) - 1).filter((i) => found[i]);
    return reply({
      answer: text.replace(/\s*\[\d\](\s*,?\s*\[\d\])*\s*\.?$/, '').trim(),
      sources: used.length ? [...new Set(used)].map((i) => sources[i]) : sources.slice(0, 1),
      mode: 'ai',
    });
  } catch (e) {
    // Logged either way, so CloudWatch shows why answers come from the FAQ (blocked: Bedrock not allowed on the account).
    console.warn(blocked(e) ? 'Bedrock unavailable, answering from the FAQ:' : 'Bedrock failed:', (e as Error).name, (e as Error).message);
    // Retrieval alone still answers: the best-matching FAQ answer, word for word.
    return reply({ answer: found[0].a, sources, mode: 'search' });
  }
};
