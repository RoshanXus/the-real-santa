// The gift name built from what Rekognition saw. Each case is a photo tested by hand on 19–20 Dec 2026, with the
// labels and box text Rekognition returned for it, so a later change can't quietly bring a fixed mistake back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameFrom } from '../functions/gift-scout/naming.ts';
import { brandOf, kindOf } from '../functions/gift-scout/vocab.ts';

type L = [name: string, conf: number, parents?: string[]];
type T = [text: string, height: number, top?: number, left?: number];
const labels = (ls: L[]) => ({ Labels: ls.map(([Name, Confidence, ps = []]) => ({ Name, Confidence, Parents: ps.map((Name) => ({ Name })) })) });
const text = (ts: T[]) => ({
  TextDetections: ts.map(([DetectedText, Height, Top = 0.1, Left = 0.1]) => ({ Type: 'LINE' as const, DetectedText, Confidence: 96, Geometry: { BoundingBox: { Height, Top, Left, Width: 0.2 } } })),
});

test('a boxed cooker: brand, model and size from the box', () => {
  const r = nameFrom(
    labels([['Cooker', 80, ['Appliance']], ['Cookware', 75], ['First Aid', 62]]),
    text([['PRESTIGE', 0.12], ['Popular', 0.08], ['TRUSTED BY MILLIONS, CRAFTED FOR THE BEST', 0.04], ['Pride', 0.03], ['2 LITRE', 0.03], ['Stainless Steel', 0.02], ['A TTK Product', 0.02]]),
    null,
  );
  assert.equal(r.title, 'Prestige Popular cooker, 2 litre');
  assert.equal(r.category, 'kitchen');
  assert.ok(!r.words.includes('A TTK Product'), 'printed small print is not offered as a word');
});

test('a logo split in two ("UL Timate") is the brand Ultimate', () => {
  const r = nameFrom(labels([['QR Code', 70]]), text([['UL Timate', 0.07], ['Pressure Cooker', 0.06], ['VOCAL', 0.02], ['CONTACT FOR ALL TYPES OF DESIGNING', 0.03]]), null);
  assert.equal(r.title, 'Ultimate Pressure Cooker');
  assert.equal(r.category, 'kitchen');
});

test('a brand split over two lines reads in its own order ("Ant Esports")', () => {
  const r = nameFrom(labels([['Joystick', 85, ['Electronics']]]), text([['ESPORTS', 0.05, 0.3, 0.5], ['ANT', 0.06, 0.2, 0.3]]), null);
  assert.equal(r.title, 'Ant Esports game controller');
  assert.equal(r.category, 'electronics');
});

test('words like "Vision" are not thrown away for containing "isi"; "Microwave safe" is', () => {
  const r = nameFrom(labels([['Business Card', 70]]), text([['BOROSIL', 0.1], ['Vision Glass Set', 0.06], ['6 pcs', 0.05], ['Microwave safe', 0.03]]), null);
  assert.equal(r.title, 'Borosil Vision Glass Set, 6 pcs');
  assert.equal(r.category, 'kitchen');
});

test('a blank shipping box is not a gift', () => {
  const r = nameFrom(labels([['Advertisement', 80], ['Poster', 80], ['Page', 70]]), text([['FRAGILE', 0.1], ['Handle with care', 0.05]]), null);
  assert.equal(r.title, '');
});

test('an unboxed cooker: the most specific label, not "Shaker" or "Cookware"', () => {
  const r = nameFrom(
    labels([['Cookware', 99], ['Bottle', 82], ['Shaker', 82, ['Bottle']], ['Pressure Cooker', 73, ['Cookware']], ['Device', 69], ['Appliance', 65, ['Device']], ['Cooker', 65, ['Appliance', 'Device']]]),
    null, null,
  );
  assert.equal(r.title, 'Pressure cooker');
  assert.equal(r.category, 'kitchen');
});

test('the same line read by Rekognition and Textract counts once, spelt without the stray space', () => {
  const r = nameFrom(
    labels([]),
    text([['UL Timate', 0.07], ['Pressure Cooker', 0.06]]),
    { Blocks: [{ BlockType: 'LINE', Text: 'ULTIMATE', Confidence: 99, Geometry: { BoundingBox: { Height: 0.05, Top: 0.1, Left: 0.1, Width: 0.2 } } }] },
  );
  assert.equal(r.title, 'Ultimate Pressure Cooker');
  assert.equal(r.words.filter((w) => w.toLowerCase().replace(/\s/g, '') === 'ultimate').length, 1);
});

test('brands match only exactly; two-letter brands only as written', () => {
  assert.equal(brandOf('PRESTIGE'), 'Prestige');
  assert.equal(brandOf('ANT ESPORTS'), 'Ant Esports');
  assert.equal(brandOf('LG'), 'LG');
  assert.equal(brandOf('lg'), undefined);
  assert.equal(brandOf('Prestigious'), undefined);
});

test('product words map to our categories', () => {
  assert.equal(kindOf('Mixer Grinder'), 'kitchen');
  assert.equal(kindOf('Power Bank'), 'electronics');
  assert.equal(kindOf('Wall Clock'), 'home decor');
  assert.equal(kindOf('Hair Dryer'), 'beauty');
  assert.equal(kindOf('Stainless Steel'), undefined);
});

test('a cooker is named a cooker, not the "Cooking Pan" Rekognition also sees', () => {
  const r = nameFrom(labels([['Cookware', 97], ['Cooking Pan', 90, ['Cookware']], ['Cooker', 70, ['Appliance']]]), null, null);
  assert.equal(r.title, 'Cooker');
});

test('other things the photo looked like are offered as suggestions', () => {
  const r = nameFrom(labels([['Cookware', 97], ['Cooking Pan', 90, ['Cookware']], ['Cooker', 70, ['Appliance']]]), null, null);
  assert.ok(r.labels.includes('Cooker') && r.labels.includes('Cooking pan'));
});

test('a colour is never offered as a gift name', () => {
  const r = nameFrom(labels([['Maroon', 90], ['Kettle', 70]]), null, null);
  assert.equal(r.title, 'Kettle');
  assert.ok(!r.labels.includes('Maroon'));
});
