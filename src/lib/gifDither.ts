import type { ColorPalette } from 'gifenc';

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

// Normalized 4x4 Bayer ordered dithering matrix in [-0.5, +0.5)
const BAYER_4X4 = [
  [-0.46875, 0.03125, -0.34375, 0.15625],
  [0.28125, -0.21875, 0.40625, -0.09375],
  [-0.28125, 0.21875, -0.40625, 0.09375],
  [0.46875, -0.03125, 0.34375, -0.15625],
];

/**
 * Maps an RGBA buffer onto a 256-color GIF palette using deterministic 4x4 Ordered Bayer
 * dithering + a 15-bit RGB555 LUT cache.
 *
 * Unlike Floyd-Steinberg error diffusion, Bayer dithering never ripples noise across static
 * backgrounds or moving edges, keeping static regions 100% stable for LZW delta-frame compression.
 */
export function applyPaletteWithDither(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette: ColorPalette,
  options?: {
    transparentMask?: Uint8Array;
    transparentIndex?: number;
    paletteOffset?: number;
    ditherStrength?: number;
  },
): Uint8Array {
  const pixelCount = width * height;
  const indices = new Uint8Array(pixelCount);
  const transparentMask = options?.transparentMask;
  const transparentIndex = options?.transparentIndex ?? 0;
  const paletteOffset = options?.paletteOffset ?? 0;
  // Tight amplitude (~5 RGB levels) smooths gradients while keeping crisp text & cube edges sharp
  const spread = 8 * (options?.ditherStrength ?? 0.65);

  const lut = new Int16Array(32768).fill(-1);
  const palLen = palette.length;

  const findNearest = (r: number, g: number, b: number): number => {
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const cached = lut[key];
    if (cached >= 0) return cached;

    let bestIdx = 0;
    let bestDist = 1e12;
    for (let k = 0; k < palLen; k++) {
      const c = palette[k];
      const dr = c[0] - r;
      const dg = c[1] - g;
      const db = c[2] - b;
      const dist = dr * dr + dg * dg + db * db;
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = k;
        if (dist === 0) break;
      }
    }
    lut[key] = bestIdx;
    return bestIdx;
  };

  for (let y = 0; y < height; y++) {
    const rowBayer = BAYER_4X4[y & 3];
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (transparentMask && transparentMask[p] === 1) {
        indices[p] = transparentIndex;
        continue;
      }

      const s = p * 4;
      const r = rgba[s];
      const g = rgba[s + 1];
      const b = rgba[s + 2];

      // Lock pure-white background & crisp white typography without injecting dithering dots
      if (r >= 248 && g >= 248 && b >= 248) {
        indices[p] = findNearest(255, 255, 255) + paletteOffset;
        continue;
      }

      const bias = rowBayer[x & 3] * spread;
      const dr = clampByte(Math.round(r + bias));
      const dg = clampByte(Math.round(g + bias));
      const db = clampByte(Math.round(b + bias));
      indices[p] = findNearest(dr, dg, db) + paletteOffset;
    }
  }

  return indices;
}
