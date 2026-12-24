// Finds the two colours that stand out most in a cover, toned to suit the silk background.

const SIZE = 48; // covers are shrunk to this first: plenty for a colour, and instant to read
const BINS = 24; // slices of the colour wheel
const APART = 3; // slices between the two colours, so the second isn't just a shade of the first
const MIN_SHARE = 0.05; // how much of the cover's colour the second one needs to count

/** Two hex colours, strongest first. A cover with only one real colour has it twice. */
export type CoverColors = [string, string];

const cache = new Map<string, Promise<CoverColors | null>>();

/** Null for black and white covers and ones that can't be read. */
export function coverColors(url: string): Promise<CoverColors | null> {
  const hit = cache.get(url);
  if (hit) return hit;
  const p = readPixels(url).then(pickColors).catch(() => null);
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

function pickColors(px: Uint8ClampedArray): CoverColors | null {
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
  const strongest = (list: number[]) => list.reduce((a, b) => (weigh(b) > weigh(a) ? b : a));
  const color = (i: number) => {
    const mean = (k: "r" | "g" | "b") => near(i).reduce((sum, b) => sum + b[k], 0) / weigh(i);
    return tone(mean("r"), mean("g"), mean("b"));
  };

  const all = bins.map((_, i) => i);
  const first = strongest(all);
  const second = strongest(
    all.filter((i) => {
      const steps = Math.abs(i - first);
      return Math.min(steps, BINS - steps) >= APART;
    }),
  );
  return [color(first), color(weigh(second) >= total * MIN_SHARE ? second : first)];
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
