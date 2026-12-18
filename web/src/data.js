// Sample community for the demo. Say so in the video.
export const CATEGORIES = ['kitchen', 'home decor', 'electronics', 'clothing', 'books', 'toys', 'beauty', 'other'];
export const CONDITIONS = ['Unopened', 'Like new', 'Used'];
// Gift cards, vouchers and codes: no condition, an exact balance, and often an expiry month.
export const DIGITAL_CATEGORIES = ['gift card', 'subscription', 'game code', 'other digital'];

export const users = [
  { id: 'ananya', name: 'Ananya', city: 'Pune', wants: ['kitchen', 'books'] },
  { id: 'rohan', name: 'Rohan', city: 'Hyderabad', wants: ['kitchen', 'lamp'] },
  { id: 'meera', name: 'Meera', city: 'Bengaluru', wants: ['scarf', 'hair dryer'] },
  { id: 'kabir', name: 'Kabir', city: 'Delhi', wants: ['kitchen', 'headphones'] },
  { id: 'ishita', name: 'Ishita', city: 'Mumbai', wants: ['books', 'decor'] },
  { id: 'arjun', name: 'Arjun', city: 'Chennai', wants: ['kitchen', 'sweater'] },
  { id: 'sana', name: 'Sana', city: 'Kolkata', wants: ['lamp', 'headphones'] },
  { id: 'dev', name: 'Dev', city: 'Jaipur', wants: ['hair dryer', 'scarf'] },
  { id: 'priya', name: 'Priya', city: 'Hyderabad', wants: ['decor', 'gift card'] },
  { id: 'nikhil', name: 'Nikhil', city: 'Pune', wants: ['smartwatch', 'headphones'] },
];

const item = (id, ownerId, title, category, value, condition, giveaway = false, note = null, extra = {}) =>
  ({ id, ownerId, title, category, value, condition, giveaway, giftedBy: null, photo: null, note, kind: 'physical', expires: null, ...extra });

export const items = [
  item('s1', 'ananya', 'Hair dryer', 'beauty', [1200, 1800], 'Unopened'),
  item('s2', 'rohan', 'Wireless headphones', 'electronics', [1500, 2500], 'Unopened', false, 'Got two pairs this Diwali. Still sealed.'),
  item('s3', 'rohan', 'Scented candle set', 'home decor', [400, 700], 'Unopened', true, 'Lavender. Free to anyone who will light them!'),
  item('s4', 'meera', 'Brass table lamp', 'home decor', [1800, 2600], 'Like new'),
  item('s5', 'kabir', 'Pashmina scarf', 'clothing', [2000, 3500], 'Unopened'),
  item('s6', 'ishita', 'Dinner set, 18 pieces', 'kitchen', [2500, 4000], 'Unopened'),
  item('s7', 'arjun', 'Smartwatch', 'electronics', [3000, 5000], 'Like new', false, 'Worn twice. Comes with the charger and box.'),
  item('s8', 'sana', 'Woollen sweater', 'clothing', [900, 1500], 'Unopened'),
  item('s9', 'sana', 'Board game', 'toys', [800, 1200], 'Unopened'),
  item('s10', 'dev', 'Novel box set', 'books', [1200, 1600], 'Like new', false, 'Read once, careful with the spines.'),
  item('s11', 'priya', 'Electric kettle', 'kitchen', [1000, 1500], 'Unopened', true),
  item('s12', 'nikhil', 'Coffee mug set', 'kitchen', [500, 800], 'Unopened'),
  item('s13', 'meera', 'Amazon gift card', 'gift card', [2000, 2000], null, false, 'Got two from work. Code still unrevealed.',
    { kind: 'digital', expires: '2027-06' }),
  item('s14', 'dev', 'Spotify Premium, 3 months', 'subscription', [357, 357], null, true, 'Already have a family plan.',
    { kind: 'digital', expires: '2027-03' }),
];
