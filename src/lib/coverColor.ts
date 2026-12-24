// Finds the colour that stands out most in a cover, toned to suit the silk background.

const SIZE = 48; // covers are shrunk to this first: plenty for a colour, and instant to read
const BINS = 24; // slices of the colour wheel

const cache = new Map<string, Promise<string | null>>();

/** A hex colour, or null for black and white covers and ones that can't be read. */
export function coverColor(url: string): Promise<string | null> {
  const hit = cache.get(url);
  if (hit) return hit;
  const p = readPixels(url).then(pickColor).catch(() => null);
  cache.set(url, p);
  return p;
}

async function readPixels(url: string): Promise<Uint8ClampedArray> {
  const img = new Image();
  img.crossOrigin = "anonymous"; // without this the browser won't let us read the pixels
  img.src = url;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(img, 0, 0, SIZE, SIZE);
  return ctx.getImageData(0, 0, SIZE, SIZE).data;
}

function pickColor(px: Uint8ClampedArray): string | null {
  // Sort the pixels by hue. Colourful ones count for more, greys for almost nothing.
  const bins = Array.from({ length: BINS }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
  let total = 0;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255;
    const g = px[i + 1] / 255;
    const b = px[i + 2] / 255;
    const max = Math.max(r, g, b);
    const chroma = max - Math.min(r, g, b);
    if (chroma < 0.08) continue;
    const sector = max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
    const bin = bins[Math.floor((sector / 6) * BINS) % BINS];
    bin.weight += chroma;
    bin.r += r * chroma;
    bin.g += g * chroma;
    bin.b += b * chroma;
    total += chroma;
  }
  if (total / (SIZE * SIZE) < 0.03) return null; // black and white

  // Count each hue together with its neighbours, so a colour split over two slices still wins.
  const near = (i: number) => [bins[(i + BINS - 1) % BINS], bins[i], bins[(i + 1) % BINS]];
  const weigh = (i: number) => near(i).reduce((sum, b) => sum + b.weight, 0);
  let best = 0;
  for (let i = 1; i < BINS; i++) if (weigh(i) > weigh(best)) best = i;

  const weight = weigh(best);
  const mean = (k: "r" | "g" | "b") => near(best).reduce((sum, b) => sum + b[k], 0) / weight;
  return tone(mean("r"), mean("g"), mean("b"));
}

// Same hue, but always about as bright as the normal silk, so the text on top stays readable.
function tone(...rgb: [number, number, number]): string {
  const max = Math.max(...rgb);
  const min = Math.min(...rgb);
  const saturation = Math.min(0.8, Math.max(0.5, (max - min) / max));
  const hue = rgb.map((c) => 1 - saturation * (1 - (c - min) / (max - min)));
  const luma = 0.2126 * hue[0] + 0.7152 * hue[1] + 0.0722 * hue[2];
  const scale = Math.min(1, 0.58 / luma);
  return `#${hue.map((c) => Math.round(c * scale * 255).toString(16).padStart(2, "0")).join("")}`;
}
