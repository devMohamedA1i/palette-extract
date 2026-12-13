import { describe, expect, it } from "vitest";
import { bestContrastPair, contrastRatio, kMeans, medianCut, pixelsFromRgba, rgbToHex } from "../src/palette";

describe("palette extraction", () => {
  it("median-cut finds dominant colors", () => {
    const pixels = [
      ...Array.from({ length: 20 }, () => ({ r: 255, g: 0, b: 0 })),
      ...Array.from({ length: 10 }, () => ({ r: 0, g: 0, b: 255 })),
    ];
    const palette = medianCut(pixels, 2);
    expect(palette).toHaveLength(2);
    expect(palette.reduce((sum, c) => sum + c.count, 0)).toBe(30);
    expect(palette[0]?.count).toBeGreaterThanOrEqual(15);
    expect(rgbToHex({ r: 255, g: 0, b: 0 })).toBe("#ff0000");
  });

  it("k-means clusters pixels", () => {
    const pixels = [
      ...Array.from({ length: 10 }, () => ({ r: 10, g: 10, b: 10 })),
      ...Array.from({ length: 10 }, () => ({ r: 240, g: 240, b: 240 })),
    ];
    const palette = kMeans(pixels, 2, 5);
    expect(palette).toHaveLength(2);
  });

  it("scores WCAG contrast", () => {
    const black = { r: 0, g: 0, b: 0 };
    const white = { r: 255, g: 255, b: 255 };
    expect(contrastRatio(black, white)).toBeGreaterThan(20);
    expect(bestContrastPair([black, white])?.ratio).toBeGreaterThan(20);
  });

  it("samples RGBA pixels skipping transparent", () => {
    const data = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 0]);
    expect(pixelsFromRgba(data)).toEqual([{ r: 255, g: 0, b: 0 }]);
  });
});
