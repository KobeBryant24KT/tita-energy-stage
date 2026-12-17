/**
 * Minimal, spec-compliant 32-bit RGBA Animated PNG (APNG) encoder.
 * Uses Sub filtering, native zlib deflate, and frame bounding-box cropping
 * to keep file sizes compact while preserving full 24-bit color + 8-bit alpha.
 */

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) {
    chunk[4 + i] = type.charCodeAt(i);
  }
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return chunk;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function applyPaethFilterRect(
  rgba: Uint8ClampedArray,
  fullWidth: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  displayedRgba: Uint8ClampedArray | null,
  maskUnchanged: boolean,
): Uint8Array {
  const fullStride = fullWidth * 4;
  const rectStride = rw * 4;
  const filtered = new Uint8Array(rh * (rectStride + 1));
  let rowBuf = new Uint8Array(rectStride);
  let prevRowBuf = new Uint8Array(rectStride);

  for (let y = 0; y < rh; y++) {
    const srcRow = (ry + y) * fullStride + rx * 4;
    if (maskUnchanged && displayedRgba) {
      for (let px = 0; px < rw; px++) {
        const s = srcRow + px * 4;
        const d = px * 4;
        if (
          Math.abs(rgba[s] - displayedRgba[s]) <= 1 &&
          Math.abs(rgba[s + 1] - displayedRgba[s + 1]) <= 1 &&
          Math.abs(rgba[s + 2] - displayedRgba[s + 2]) <= 1
        ) {
          rowBuf[d] = 0;
          rowBuf[d + 1] = 0;
          rowBuf[d + 2] = 0;
          rowBuf[d + 3] = 0;
        } else {
          rowBuf[d] = rgba[s];
          rowBuf[d + 1] = rgba[s + 1];
          rowBuf[d + 2] = rgba[s + 2];
          rowBuf[d + 3] = 255;
          displayedRgba[s] = rgba[s];
          displayedRgba[s + 1] = rgba[s + 1];
          displayedRgba[s + 2] = rgba[s + 2];
          displayedRgba[s + 3] = 255;
        }
      }
    } else {
      rowBuf.set(rgba.subarray(srcRow, srcRow + rectStride));
    }

    const dstRow = y * (rectStride + 1);
    filtered[dstRow] = 4; // Filter type 4: Paeth
    for (let x = 0; x < rectStride; x++) {
      const val = rowBuf[x];
      const left = x >= 4 ? rowBuf[x - 4] : 0;
      const up = y > 0 ? prevRowBuf[x] : 0;
      const upLeft = y > 0 && x >= 4 ? prevRowBuf[x - 4] : 0;
      filtered[dstRow + 1 + x] = (val - paethPredictor(left, up, upLeft)) & 0xff;
    }

    const tmp = prevRowBuf;
    prevRowBuf = rowBuf;
    rowBuf = tmp;
  }

  return filtered;
}

function adler32(data: Uint8Array): number {
  let a = 1;
  let b = 0;
  const MOD = 65521;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % MOD;
    b = (b + a) % MOD;
  }
  return ((b << 16) | a) >>> 0;
}

function storedZlibFallback(raw: Uint8Array): Uint8Array {
  const maxBlock = 65535;
  const numBlocks = Math.max(1, Math.ceil(raw.length / maxBlock));
  const out = new Uint8Array(2 + numBlocks * 5 + raw.length + 4);
  let pos = 0;
  out[pos++] = 0x78;
  out[pos++] = 0x01;

  for (let i = 0; i < numBlocks; i++) {
    const start = i * maxBlock;
    const end = Math.min(raw.length, start + maxBlock);
    const len = end - start;
    const isLast = i === numBlocks - 1;
    out[pos++] = isLast ? 1 : 0;
    out[pos++] = len & 0xff;
    out[pos++] = (len >>> 8) & 0xff;
    const nlen = (~len) & 0xffff;
    out[pos++] = nlen & 0xff;
    out[pos++] = (nlen >>> 8) & 0xff;
    out.set(raw.subarray(start, end), pos);
    pos += len;
  }

  const adler = adler32(raw);
  const view = new DataView(out.buffer);
  view.setUint32(pos, adler, false);
  return out;
}

async function compressZlib(raw: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream === 'undefined') {
    return storedZlibFallback(raw);
  }
  try {
    const cs = new CompressionStream('deflate');
    const writer = cs.writable.getWriter();
    const copy = new Uint8Array(raw.length);
    copy.set(raw);
    void writer.write(copy);
    void writer.close();
    const compressed = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(compressed);
  } catch {
    return storedZlibFallback(raw);
  }
}

export class ApngEncoder {
  private width: number;
  private height: number;
  private chunks: Uint8Array[] = [];
  private seq = 0;
  private frameIndex = 0;
  private displayedRgba: Uint8ClampedArray | null = null;

  constructor(width: number, height: number, totalFrames: number, numPlays = 0) {
    this.width = width;
    this.height = height;
    this.chunks.push(PNG_SIGNATURE);

    // IHDR
    const ihdr = new Uint8Array(13);
    const ihdrView = new DataView(ihdr.buffer);
    ihdrView.setUint32(0, width, false);
    ihdrView.setUint32(4, height, false);
    ihdr[8] = 8;
    ihdr[9] = 6; // RGBA
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;
    this.chunks.push(makeChunk('IHDR', ihdr));

    // acTL
    const actl = new Uint8Array(8);
    const actlView = new DataView(actl.buffer);
    actlView.setUint32(0, totalFrames, false);
    actlView.setUint32(4, numPlays, false);
    this.chunks.push(makeChunk('acTL', actl));
  }

  private findBoundingRect(
    rgba: Uint8ClampedArray,
    transparent: boolean,
  ): { x: number; y: number; w: number; h: number } {
    const W = this.width;
    const H = this.height;

    if (this.frameIndex === 0) {
      return { x: 0, y: 0, w: W, h: H };
    }

    let minX = W;
    let minY = H;
    let maxX = -1;
    let maxY = -1;

    if (transparent) {
      // With dispose=1 (clear to transparent), crop tightly to non-empty foreground pixels
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const a = rgba[(y * W + x) * 4 + 3];
          if (a > 0) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
    } else if (this.displayedRgba) {
      // Opaque background with dispose=0 + blend_op=1: crop tightly to pixels changed since displayed canvas
      const prev = this.displayedRgba;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          if (
            Math.abs(rgba[i] - prev[i]) > 1 ||
            Math.abs(rgba[i + 1] - prev[i + 1]) > 1 ||
            Math.abs(rgba[i + 2] - prev[i + 2]) > 1
          ) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      return { x: 0, y: 0, w: 1, h: 1 };
    }
    return {
      x: minX,
      y: minY,
      w: maxX - minX + 1,
      h: maxY - minY + 1,
    };
  }

  async addFrame(rgba: Uint8ClampedArray, delayMs: number, transparent: boolean): Promise<void> {
    const rect = this.findBoundingRect(rgba, transparent);
    const useOverDelta = !transparent && this.frameIndex > 0 && this.displayedRgba !== null;

    const fctl = new Uint8Array(26);
    const view = new DataView(fctl.buffer);
    view.setUint32(0, this.seq++, false);
    view.setUint32(4, rect.w, false);
    view.setUint32(8, rect.h, false);
    view.setUint32(12, rect.x, false);
    view.setUint32(16, rect.y, false);
    view.setUint16(20, Math.max(10, Math.round(delayMs)), false);
    view.setUint16(22, 1000, false);
    fctl[24] = transparent ? 1 : 0; // dispose_op: background for transparent, none for opaque
    fctl[25] = useOverDelta ? 1 : 0; // blend_op: 1 (OVER) skips unchanged (0,0,0,0) pixels
    this.chunks.push(makeChunk('fcTL', fctl));

    const filtered = applyPaethFilterRect(
      rgba,
      this.width,
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      this.displayedRgba,
      useOverDelta,
    );
    const zlibData = await compressZlib(filtered);

    if (this.frameIndex === 0) {
      this.chunks.push(makeChunk('IDAT', zlibData));
    } else {
      const fdat = new Uint8Array(4 + zlibData.length);
      new DataView(fdat.buffer).setUint32(0, this.seq++, false);
      fdat.set(zlibData, 4);
      this.chunks.push(makeChunk('fdAT', fdat));
    }

    if (!transparent && this.frameIndex === 0) {
      this.displayedRgba = new Uint8ClampedArray(rgba);
    }
    this.frameIndex++;
  }

  finish(): Blob {
    this.chunks.push(makeChunk('IEND', new Uint8Array(0)));
    const totalBytes = this.chunks.reduce((sum, c) => sum + c.length, 0);
    const out = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of this.chunks) {
      out.set(chunk, offset);
      offset += chunk.length;
    }
    return new Blob([out], { type: 'image/png' });
  }
}
