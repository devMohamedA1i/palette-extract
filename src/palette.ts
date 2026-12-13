export interface Rgb { r: number; g: number; b: number }
export interface PaletteColor extends Rgb { count: number; hex: string }

export function rgbToHex({ r, g, b }: Rgb): string {
  const part = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`;
}

export function pixelsFromRgba(data: Uint8ClampedArray, maxSamples = 10000): Rgb[] {
  const stride = Math.max(1, Math.floor(data.length / 4 / maxSamples) || 1);
  const pixels: Rgb[] = [];
  for (let i = 0; i + 3 < data.length; i += 4 * stride) {
    if ((data[i + 3] ?? 255) < 128) continue;
    pixels.push({ r: data[i]!, g: data[i + 1]!, b: data[i + 2]! });
  }
  return pixels;
}

interface Box { pixels: Rgb[] }

function channelRange(pixels: Rgb[], key: keyof Rgb): number {
  let min = 255, max = 0;
  for (const p of pixels) { min = Math.min(min, p[key]); max = Math.max(max, p[key]); }
  return max - min;
}

export function medianCut(pixels: Rgb[], colorCount = 5): PaletteColor[] {
  if (!pixels.length || colorCount < 1) return [];
  let boxes: Box[] = [{ pixels }];
  while (boxes.length < colorCount) {
    let target = -1;
    let targetRange = 0;
    boxes.forEach((box, i) => {
      if (box.pixels.length < 2) return;
      const range = Math.max(channelRange(box.pixels, "r"), channelRange(box.pixels, "g"), channelRange(box.pixels, "b"));
      if (range > targetRange) { targetRange = range; target = i; }
    });
    if (target < 0) break;
    const box = boxes[target]!;
    const ranges = { r: channelRange(box.pixels, "r"), g: channelRange(box.pixels, "g"), b: channelRange(box.pixels, "b") };
    const channel = (Object.entries(ranges).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "r") as keyof Rgb;
    const sorted = [...box.pixels].sort((a, b) => a[channel] - b[channel]);
    const mid = Math.floor(sorted.length / 2);
    boxes.splice(target, 1, { pixels: sorted.slice(0, mid) }, { pixels: sorted.slice(mid) });
  }
  return boxes
    .filter((b) => b.pixels.length)
    .map((box) => {
      const avg = box.pixels.reduce((acc, p) => ({ r: acc.r + p.r, g: acc.g + p.g, b: acc.b + p.b }), { r: 0, g: 0, b: 0 });
      const rgb = { r: avg.r / box.pixels.length, g: avg.g / box.pixels.length, b: avg.b / box.pixels.length };
      return { ...rgb, count: box.pixels.length, hex: rgbToHex(rgb) };
    })
    .sort((a, b) => b.count - a.count);
}

export function kMeans(pixels: Rgb[], k = 5, iterations = 20): PaletteColor[] {
  if (!pixels.length || k < 1) return [];
  const centers: Rgb[] = pixels.filter((_, i) => i % Math.ceil(pixels.length / k) === 0).slice(0, k).map((p) => ({ ...p }));
  while (centers.length < k) centers.push({ ...pixels[centers.length % pixels.length]! });
  const assignment = new Array<number>(pixels.length).fill(0);
  for (let iter = 0; iter < iterations; iter += 1) {
    pixels.forEach((p, i) => {
      let best = 0, bestDist = Infinity;
      centers.forEach((c, ci) => {
        const d = (p.r - c.r) ** 2 + (p.g - c.g) ** 2 + (p.b - c.b) ** 2;
        if (d < bestDist) { bestDist = d; best = ci; }
      });
      assignment[i] = best;
    });
    centers.forEach((_, ci) => {
      const members = pixels.filter((_, i) => assignment[i] === ci);
      if (members.length) {
        centers[ci] = {
          r: members.reduce((s, p) => s + p.r, 0) / members.length,
          g: members.reduce((s, p) => s + p.g, 0) / members.length,
          b: members.reduce((s, p) => s + p.b, 0) / members.length,
        };
      }
    });
  }
  return centers.map((c, ci) => ({
    ...c,
    count: assignment.filter((a) => a === ci).length,
    hex: rgbToHex(c),
  })).filter((c) => c.count > 0).sort((a, b) => b.count - a.count);
}

export function relativeLuminance({ r, g, b }: Rgb): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relativeLuminance(a), l2 = relativeLuminance(b);
  const light = Math.max(l1, l2), dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

export function bestContrastPair(colors: Rgb[]): { foreground: Rgb; background: Rgb; ratio: number } | null {
  let best: { foreground: Rgb; background: Rgb; ratio: number } | null = null;
  for (const fg of colors) {
    for (const bg of colors) {
      if (fg === bg) continue;
      const ratio = contrastRatio(fg, bg);
      if (!best || ratio > best.ratio) best = { foreground: fg, background: bg, ratio };
    }
  }
  return best;
}
