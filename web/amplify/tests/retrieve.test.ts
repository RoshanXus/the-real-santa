// "Ask Santa" retrieval: everyday questions must find the FAQ answer that really answers them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retrieve } from '../functions/santa-help/retrieve.ts';

const top = (q: string) => retrieve(q)[0]?.id;

const cases: [string, string[]][] = [
  ['When do I get my money back?', ['when', 'step-back', 'fee']],
  ['what if they send me something broken', ['wrong']],
  ['they kept my gift and sent nothing, is it a scam?', ['kept', 'cheat']],
  ['who can see my home address', ['address']],
  ['can someone see my home address?', ['address']],
  ['are refunds slow', ['when', 'step-back']],
  ['how do I pay', ['how', 'card']],
  ['can I cancel the swap', ['cancel']],
  ['is the deposit a fee?', ['fee', 'deposit']],
  ['the courier lost my parcel', ['lost', 'missed']],
  ['can I give something away for free', ['free', 'freedeposit']],
  ['do I need a deposit for a free gift', ['freedeposit']],
  ['can I swap amazon gift cards', ['digital']],
  ['why did the form fill itself in', ['photo']],
  ['i have a tumbler can i get a swap here', ['list']],
  ['can I swap my mug', ['list']],
];

for (const [q, ok] of cases) {
  test(`"${q}" finds ${ok.join(' or ')}`, () => {
    assert.ok(ok.includes(top(q)), `got ${top(q)}: ${retrieve(q).map((p) => `${p.id} ${p.score.toFixed(1)}`).join(', ')}`);
  });
}

test('an unrelated question finds nothing', () => {
  assert.equal(retrieve('what is the capital of France').length, 0);
});

test('"how do deposits work" is about deposits, not how a swap works', () => {
  assert.equal(retrieve('how do deposits work')[0]?.id, 'deposit');
});
