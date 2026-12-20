import { DetectLabelsCommand, DetectTextCommand, RekognitionClient } from '@aws-sdk/client-rekognition';
import { HeadObjectCommand, S3Client } from '@aws-sdk/client-s3';

// The packing photo, checked against the listing before the parcel ships. Amazon Rekognition lists what it sees in
// both photos and reads any text on the box; if they share something specific (a pressure cooker, the brand), the
// receiver sees "looks like the listing". If both show clear but different things, they see a warning to look
// closely when it arrives. It never blocks a handover: a photo can be dim or half-packed, so people still decide.

// Things in almost any photo, which say nothing about which gift it is.
const GENERIC = /^(product|box|indoors|electronics|device|electrical device|appliance|machine|furniture|text|cardboard|carton|package|package delivery|packaging and labeling|label|white background|person|people|human|adult|man|woman|male|female|boy|girl|child|hand|finger|arm|body part|table|tabletop|desk|floor|flooring|wall|room|shelf|wood|plywood|hardwood|plastic|paper|page|home decor|interior design|photography|art|logo|symbol|trademark|shadow|light|lighting|pattern|texture|rectangle|cushion|blanket|bed|couch|linen|bag|plastic bag|tape|bubble wrap|red|maroon|crimson|blue|navy blue|green|yellow|orange|purple|violet|pink|magenta|brown|black|white|grey|gray|beige|cyan|turquoise|gold|silver|color|colour)$/i; // two red things are not the same gift

export type ProofCheck = { verdict: 'match' | 'differs' | 'unsure'; shared: string[]; at: string };

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4);

// Pure: what the two photos have in common. `listing` is empty when the gift has no photo; the title still counts.
export function proofVerdict(listing: string[], packing: string[], packingText: string[], title: string): Omit<ProofCheck, 'at'> {
  const specific = (labels: string[]) => [...new Set(labels.map((l) => l.toLowerCase()).filter((l) => !GENERIC.test(l)))];
  const seen = new Set(specific(listing));
  const packed = specific(packing);
  const shared = packed.filter((l) => seen.has(l));
  const onBox = ` ${packingText.join(' ').toLowerCase()} ${packed.join(' ')} `;
  const named = words(title).filter((w) => onBox.includes(w));
  const both = [...new Set([...named, ...shared])].slice(0, 3);
  if (both.length) return { verdict: 'match', shared: both };
  if (seen.size && packed.length) return { verdict: 'differs', shared: [] };
  return { verdict: 'unsure', shared: [] };
}

const rek = new RekognitionClient({});
const labelsOf = async (bucket: string, key: string) => (await rek.send(new DetectLabelsCommand({
  Image: { S3Object: { Bucket: bucket, Name: key } }, MaxLabels: 25, MinConfidence: 70,
}))).Labels?.map((l) => l.Name ?? '').filter(Boolean) ?? [];
const textOf = async (bucket: string, key: string) => (await rek.send(new DetectTextCommand({
  Image: { S3Object: { Bucket: bucket, Name: key } },
}))).TextDetections?.filter((t) => t.Type === 'LINE' && (t.Confidence ?? 0) > 80).map((t) => t.DetectedText ?? '') ?? [];

// Is the packing photo really uploaded? A request can't name a photo that isn't there. Only a definite "not found"
// says no; any other error lets the handover go on (the photo is checked again when it's shown).
const s3 = new S3Client({});
export async function proofExists(key: string) {
  const bucket = process.env.PHOTO_BUCKET;
  if (!bucket) return true;
  try {
    await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return true;
  } catch (err: any) {
    if (err?.name === 'NotFound' || err?.$metadata?.httpStatusCode === 404) return false;
    console.warn('Packing photo lookup failed', err?.name);
    return true;
  }
}

// Reads both photos straight from S3 (in Mumbai, like Rekognition); nothing is copied or kept. Null if it can't run.
export async function checkProof(proofKey: string, listingKey: string | null | undefined, title: string): Promise<ProofCheck | null> {
  const bucket = process.env.PHOTO_BUCKET;
  if (!bucket) return null;
  try {
    const [packing, packingText, listing] = await Promise.all([
      labelsOf(bucket, proofKey), textOf(bucket, proofKey), listingKey ? labelsOf(bucket, listingKey) : Promise.resolve([]),
    ]);
    return { ...proofVerdict(listing, packing, packingText, title), at: new Date().toISOString() };
  } catch (err: any) {
    console.warn('Packing photo check failed', err?.name, err?.message);
    return null;
  }
}
