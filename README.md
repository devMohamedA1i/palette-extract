# web-palette-extract

Median-cut and k-means dominant color extraction with WCAG contrast-pair scoring for browser media tools.
Built with TypeScript for browser-first web applications and edge runtimes, it is designed to run locally and be exercised entirely offline in tests.

## Problem

Design tools need representative palettes and readable foreground/background pairs. This package extracts dominant colors deterministically from raw pixels and scores contrast by WCAG luminance.

## Quickstart

1. Install:

```bash
npm install
```

2. Extract a palette:

```ts
import { medianCut, pixelsFromRgba, bestContrastPair } from 'web-palette-extract';

const palette = medianCut(pixelsFromRgba(imageData.data), 5);
const pair = bestContrastPair(palette);
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Median cut recursively splits the largest channel range; k-means uses deterministic evenly spaced initial centers. Contrast uses WCAG relative luminance and ratio; `bestContrastPair` searches all ordered pairs.

## Usage

```ts
const palette = kMeans(pixels, 5);
console.log(palette.map((c) => c.hex));
```

Exports are `medianCut`, `kMeans`, `pixelsFromRgba`, `contrastRatio`, `bestContrastPair`, `relativeLuminance`, and `rgbToHex`.

## License

Apache-2.0. See [LICENSE](LICENSE).
