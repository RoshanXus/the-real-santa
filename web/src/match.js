// Does `user` want `item`? Never their own item, never a gift they gave (hide from the giver).
// shortcut: keyword match on title + category; swap for the agent's judgment once Bedrock is wired in.
export function wants(user, item) {
  if (!user || item.ownerId === user.id || item.giftedBy === user.id) return false;
  const text = `${item.title} ${item.category}`.toLowerCase();
  return user.wants.some((w) => w && text.includes(w.toLowerCase()));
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
