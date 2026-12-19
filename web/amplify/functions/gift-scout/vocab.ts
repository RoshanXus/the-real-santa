// Words for naming a gift from what's printed on its box, when Rekognition (not Bedrock) reads the photo.

// Brands common in Indian gifting, spelt as they brand themselves. A line read off a box that matches one (even split
// by a stylised logo, like "UL Timate") becomes the brand and goes first in the name.
export const BRANDS = [
  // kitchen
  'Prestige', 'Hawkins', 'Pigeon', 'Butterfly', 'Preethi', 'Bajaj', 'Usha', 'Morphy Richards', 'Kent', 'Borosil',
  'Milton', 'Cello', 'Signoraware', 'Tupperware', 'Wonderchef', 'Vinod', 'Nirlep', 'Inalsa', 'Kenstar', 'Lifelong',
  'Agaro', 'Solimo', 'Ultimate', 'Hindware', 'Crompton', 'Havells', 'Philips', 'Orient', 'Glen', 'Sujata', 'Maharaja Whiteline',
  'La Opala', 'Corelle', 'Treo', 'Larah', 'Femora',
  // electronics
  'Samsung', 'Sony', 'LG', 'JBL', 'boAt', 'Noise', 'Boult', 'Zebronics', 'Mi', 'Xiaomi', 'Redmi', 'realme', 'OnePlus',
  'Apple', 'Fire-Boltt', 'pTron', 'Portronics', 'Ambrane', 'Ant Esports', 'Redgear', 'Cosmic Byte', 'Logitech', 'HP',
  'Dell', 'Lenovo', 'Canon', 'Nikon', 'Amazfit', 'Marshall', 'Bose', 'Sennheiser', 'Skullcandy', 'Syska', 'Wipro',
  // watches, beauty, clothing, bags
  'Titan', 'Fastrack', 'Sonata', 'Casio', 'Timex', 'Fossil', 'Lakmé', 'Nivea', 'Himalaya', 'Mamaearth', 'Biotique',
  'Lotus', 'Plum', 'Maybelline', "L'Oréal", 'Dove', 'Park Avenue', 'Fogg', 'Wild Stone', 'Nykaa', 'Bombay Dyeing',
  'Raymond', 'Allen Solly', 'Peter England', 'Van Heusen', "Levi's", 'Puma', 'Adidas', 'Nike', 'Bata', 'Wildcraft',
  'Skybags', 'American Tourister', 'Safari', 'VIP', 'Fabindia', 'Chumbak',
  // toys, books, gifts
  'Funskool', 'Hasbro', 'Mattel', 'Lego', 'Hot Wheels', 'Archies', 'Hallmark', 'Penguin', 'Scholastic',
];

// A kind of gift, by the words that name it on a box or in a photo label.
export const KINDS: [string, RegExp][] = [
  ['books', /\b(book|books|novel|publication|comics|box set|paperback|hardcover)\b/i],
  ['kitchen', /\b(pressure cooker|cooker|cookware|pot|pan|kadai|kadhai|tawa|kettle|cup|cups|mug|mugs|dish|dinner set|dinnerware|plate|plates|bowl|bowls|utensil|blender|mixer|grinder|juicer|toaster|sandwich maker|induction|cooktop|jar|cutlery|flask|bottle set|water bottle|lunch box|tiffin|casserole|container set|glass set|tea set|coffee maker|air fryer|chopper|knife set|mixer grinder|hand blender|rice cooker|oven|otg)\b/i],
  ['electronics', /\b(headphones|headphone|earphones|earbuds|neckband|phone|smartphone|camera|smartwatch|watch|speaker|soundbar|computer|laptop|tablet|joystick|controller|gamepad|drone|headset|propeller|helicopter|power bank|charger|trimmer|shaver|mouse|keyboard|router|smart band|fitness band|projector)\b/i],
  ['clothing', /\b(shirt|t-shirt|sweater|sweatshirt|hoodie|scarf|stole|shawl|shoe|shoes|footwear|sneakers|coat|jacket|dress|hat|cap|handbag|wallet|belt|sari|saree|kurta|kurti|dupatta|socks|backpack|bag|trolley|luggage)\b/i],
  ['toys', /\b(toy|toys|board game|puzzle|doll|teddy|soft toy|lego|blocks|car set|action figure|game set)\b/i],
  ['beauty', /\b(cosmetics|perfume|deodorant|deo|lipstick|hair dryer|hair straightener|lotion|cream|face wash|serum|gift set|grooming kit|nail polish|kajal|eyeliner|body wash|shampoo)\b/i],
  ['home decor', /\b(lamp|candle|candles|vase|cushion|cushion cover|clock|wall clock|photo frame|frame|pottery|porcelain|idol|showpiece|bedsheet|bed sheet|blanket|quilt|towel|towel set|curtain|rug|planter|diya|wall art|painting)\b/i],
];

export const kindOf = (name: string) => KINDS.find(([, re]) => re.test(name))?.[0];

const key = (t: string) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const BRAND_KEYS = BRANDS.map((b) => [key(b), b] as const).filter(([k]) => k.length >= 2);

// The brand a piece of box text is, if any: an exact match once spaces and marks are ignored ("UL Timate" is Ultimate).
// Two-letter brands (LG, HP, Mi) must match exactly as written, so short noise doesn't count.
export const brandOf = (text: string) => {
  const k = key(text);
  const hit = BRAND_KEYS.find(([b]) => b === k);
  if (!hit) return undefined;
  return hit[0].length > 2 || text.trim().toUpperCase() === hit[1].toUpperCase() ? hit[1] : undefined;
};
