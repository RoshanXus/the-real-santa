// Words people use for a want → words that show up in gift titles and categories.
// shortcut: a hand-made list; Bedrock's judgment replaces it once wired in.
const RELATED = {
  kitchen: ['cooker', 'kettle', 'mug', 'dinner set', 'pan', 'cookware', 'crockery', 'tiffin'],
  cooking: ['kitchen', 'cooker', 'pan', 'cookware'],
  decor: ['lamp', 'candle', 'vase', 'frame', 'cushion'],
  home: ['home decor', 'lamp', 'candle', 'cushion'],
  clothes: ['clothing', 'shirt', 'sweater', 'kurta', 'saree', 'scarf', 'shawl', 'jacket'],
  clothing: ['shirt', 'sweater', 'kurta', 'saree', 'scarf', 'shawl', 'jacket'],
  books: ['book', 'novel'],
  reading: ['book', 'books', 'novel'],
  music: ['headphones', 'earphones', 'earbuds', 'speaker'],
  headphones: ['earphones', 'earbuds'],
  watch: ['smartwatch'],
  smartwatch: ['fitness band'],
  games: ['game', 'board game', 'game code', 'toys'],
  game: ['board game', 'game code'],
  beauty: ['hair dryer', 'perfume', 'makeup', 'skincare'],
  'gift card': ['voucher'],
  voucher: ['gift card'],
};
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A want matches whole words only ("car" must not match "scarf"), singular or plural.
const termsFor = (want) => {
  const w = want.trim().toLowerCase();
  const base = w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w;
  return [...new Set([w, base, ...(RELATED[w] ?? []), ...(RELATED[base] ?? [])])];
};
const hits = (text, term) => new RegExp(`\\b${escape(term)}(s|es)?\\b`).test(text);

// Does `user` want `item`? Never their own item, never a gift they gave (hide from the giver).
export function wants(user, item) {
  if (!user || item.ownerId === user.id || item.giftedBy === user.id) return false;
  const text = `${item.title} ${item.category}`.toLowerCase();
  return user.wants.some((w) => w && termsFor(w).some((t) => hits(text, t)));
}

// A swap is two people who each want something the other listed: me⇄b. Price is never checked.
// Giveaways are one-way, so they're listed apart as `free`.
export function findSwaps(meId, users, items) {
  const byId = Object.fromEntries(users.map((u) => [u.id, u]));
  const trade = items.filter((i) => !i.giveaway);
  const pick = (from, to) => trade.find((i) => i.ownerId === from && wants(byId[to], i));
  const give = (from, to) => ({ from: byId[from], to: byId[to], item: pick(from, to) });
  const others = users.map((u) => u.id).filter((id) => id !== meId);

  const swaps = [];
  for (const b of others) {
    const ring = [give(meId, b), give(b, meId)];
    if (ring.every((g) => g.item)) swaps.push(ring);
  }

  const free = items.filter((i) => i.giveaway && wants(byId[meId], i));
  return {
    swaps: swaps.map((gives) => ({ id: gives.map((g) => g.item.id).join('>'), gives })),
    free,
  };
}

// Everything the whole community could swap right now: distinct swaps, and every gift that would move.
// A giveaway goes to the first person who wants it.
export function communityActivity(users, items) {
  const byId = Object.fromEntries(users.map((u) => [u.id, u]));
  const cycles = new Set(), moves = new Map(), claimed = new Set();
  for (const u of users) {
    const { swaps, free } = findSwaps(u.id, users, items);
    for (const s of swaps) {
      cycles.add(s.gives.map((g) => g.item.id).sort().join());
      for (const g of s.gives) moves.set(`${g.item.id}>${g.to.id}`, g);
    }
    for (const i of free) {
      if (claimed.has(i.id)) continue;
      claimed.add(i.id);
      moves.set(`${i.id}>${u.id}`, { from: byId[i.ownerId], to: u, item: i, free: true });
    }
  }
  return { cycles: cycles.size, moves: [...moves.values()] };
}
