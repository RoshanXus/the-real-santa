// Shrink a photo to a JPEG data URL: small enough for localStorage now and for Bedrock later.
export async function shrink(file, max = 800) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; // JPEG has no transparency: a cut-out PNG would otherwise turn black behind the gift
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}

// How to fill the space around a photo shown whole (object-fit: contain), so there are no grey bars.
// Reads the photo's edge pixels: a plain backdrop (studio white, grey) → fill with that exact colour;
// a busy one (a room, a table) → a blurred copy of the photo behind it. Photos from S3 need CORS to be read
// (crossOrigin below); the bucket allows it. Data URLs need nothing.
const fills = new Map();
export function edgeFill(src) {
  if (!fills.has(src)) fills.set(src, (async () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = src;
    await img.decode();
    const n = 32;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = n;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data;
    // Bars only ever show beside the photo's long sides: left/right of a tall photo, above/below a wide one.
    const tall = img.naturalHeight >= img.naturalWidth;
    const edge = [];
    for (let i = 0; i < n; i++) {
      for (const [x, y] of tall ? [[0, i], [n - 1, i]] : [[i, 0], [i, n - 1]]) {
        const k = (y * n + x) * 4;
        edge.push([d[k], d[k + 1], d[k + 2]]);
      }
    }
    // The most common edge colour (in coarse buckets). If most of the edge is that colour, the backdrop is plain,
    // even when an arm or a corner of the gift touches the edge; fill with the average of those matching pixels.
    const key = (p) => p.map((v) => v >> 4).join();
    const counts = new Map();
    for (const p of edge) counts.set(key(p), (counts.get(key(p)) ?? 0) + 1);
    const top = [...counts].sort((a, b) => b[1] - a[1])[0][0].split(',').map((v) => v * 16 + 8);
    const near = edge.filter((p) => Math.hypot(p[0] - top[0], p[1] - top[1], p[2] - top[2]) < 32);
    if (near.length / edge.length < 0.7) return { blur: true };
    const avg = [0, 1, 2].map((j) => Math.round(near.reduce((s, p) => s + p[j], 0) / near.length));
    return { color: `rgb(${avg.join(' ')})` };
  })().catch(() => ({ blur: true })));
  return fills.get(src);
}
