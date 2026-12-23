export const STAGE_WIDTH = 1672;
export const STAGE_HEIGHT = 941;

const OUTER_CUBES = [
  {
    key: 'goal',
    label: 'AI 目标',
    x: 714,
    y: 26,
    w: 243,
    h: 228,
    cx: 836,
    cy: 140,
    color: '#8B5CF6',
    rgb: '139, 92, 246',
    waveOrder: 0,
  },
  {
    key: 'perf',
    label: 'AI 绩效',
    x: 1198,
    y: 192,
    w: 246,
    h: 235,
    cx: 1321,
    cy: 309,
    color: '#10B981',
    rgb: '16, 185, 129',
    waveOrder: 1,
  },
  {
    key: 'proj',
    label: 'AI 项目',
    x: 1040,
    y: 492,
    w: 256,
    h: 243,
    cx: 1168,
    cy: 613,
    color: '#F43F5E',
    rgb: '244, 63, 94',
    waveOrder: 2,
  },
  {
    key: 'comp',
    label: 'AI 薪酬',
    x: 418,
    y: 492,
    w: 258,
    h: 243,
    cx: 547,
    cy: 613,
    color: '#F59E0B',
    rgb: '245, 158, 11',
    waveOrder: 3,
  },
  {
    key: 'exec',
    label: 'AI 执行',
    x: 273,
    y: 192,
    w: 247,
    h: 235,
    cx: 396,
    cy: 309,
    color: '#0EA5E9',
    rgb: '14, 165, 233',
    waveOrder: 4,
  },
];

const CORE = {
  x: 696,
  y: 284,
  w: 287,
  h: 210,
  cx: 839,
  cy: 389,
};

// Geometry calibrated closely to the original design blueprint
const MAIN_RING = { cx: 839, cy: 424, rx: 642, ry: 226 };
const INNER_BRACKET_RING = { cx: 839, cy: 404, rx: 250, ry: 66 };
const INNER_HALO_RING = { cx: 839, cy: 364, rx: 316, ry: 98 };
const OUTER_WIRE_PRIMARY = { cx: 839, cy: 410, rx: 716, ry: 234 };
const OUTER_WIRE_SECONDARY = { cx: 839, cy: 418, rx: 738, ry: 248 };

function positiveMod(val, m = 1) {
  return ((val % m) + m) % m;
}

const titaCoreCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
const spriteGlowCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
const mascotSplitCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

const TITA_BLOOM_PAD = 36;
const CUBE_GLOW_PAD = 24;

function getSpriteGlowCanvas(source, rgb, blur = 10, pad = CUBE_GLOW_PAD) {
  if (typeof document === 'undefined' || !source) return null;
  let byRgb = spriteGlowCache?.get(source);
  if (byRgb && byRgb.has(rgb)) {
    return byRgb.get(rgb);
  }

  const w = source.naturalWidth || source.width;
  const h = source.naturalHeight || source.height;
  if (!w || !h) return null;

  const tintCanvas = document.createElement('canvas');
  tintCanvas.width = w;
  tintCanvas.height = h;
  const tintCtx = tintCanvas.getContext('2d');
  if (!tintCtx) return null;
  tintCtx.drawImage(source, 0, 0, w, h);
  tintCtx.globalCompositeOperation = 'source-in';
  tintCtx.fillStyle = `rgb(${rgb})`;
  tintCtx.fillRect(0, 0, w, h);

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = w + pad * 2;
  glowCanvas.height = h + pad * 2;
  const glowCtx = glowCanvas.getContext('2d');
  if (!glowCtx) return null;
  glowCtx.shadowColor = `rgb(${rgb})`;
  glowCtx.shadowBlur = blur;
  glowCtx.drawImage(tintCanvas, pad, pad);

  if (spriteGlowCache) {
    if (!byRgb) {
      byRgb = new Map();
      spriteGlowCache.set(source, byRgb);
    }
    byRgb.set(rgb, glowCanvas);
  }
  return glowCanvas;
}

function getMascotSplitLayers(mascotImg) {
  if (typeof document === 'undefined' || !mascotImg) return null;
  if (mascotSplitCache && mascotSplitCache.has(mascotImg)) {
    return mascotSplitCache.get(mascotImg);
  }

  const mw = mascotImg.naturalWidth || mascotImg.width || 1568;
  const mh = mascotImg.naturalHeight || mascotImg.height || 1632;
  if (!mw || !mh || mh <= 1337) return null;

  const pedY = 1212;
  const pedH = mh - pedY;
  const pedestalCanvas = document.createElement('canvas');
  pedestalCanvas.width = mw;
  pedestalCanvas.height = pedH;
  const pedCtx = pedestalCanvas.getContext('2d');
  if (!pedCtx) return null;

  pedCtx.beginPath();
  pedCtx.moveTo(0, 0);
  pedCtx.lineTo(568, 0);
  pedCtx.lineTo(568, 1336 - pedY);
  pedCtx.lineTo(1006, 1336 - pedY);
  pedCtx.lineTo(1006, 0);
  pedCtx.lineTo(mw, 0);
  pedCtx.lineTo(mw, pedH);
  pedCtx.lineTo(0, pedH);
  pedCtx.closePath();
  pedCtx.clip();
  pedCtx.drawImage(mascotImg, 0, -pedY, mw, mh);

  const zebraH = 1337;
  const zebraCanvas = document.createElement('canvas');
  zebraCanvas.width = mw;
  zebraCanvas.height = zebraH;
  const zebraCtx = zebraCanvas.getContext('2d');
  if (!zebraCtx) return null;

  zebraCtx.beginPath();
  zebraCtx.moveTo(0, 0);
  zebraCtx.lineTo(mw, 0);
  zebraCtx.lineTo(mw, 1212);
  zebraCtx.lineTo(1006, 1212);
  zebraCtx.lineTo(1006, 1337);
  zebraCtx.lineTo(568, 1337);
  zebraCtx.lineTo(568, 1212);
  zebraCtx.lineTo(0, 1212);
  zebraCtx.closePath();
  zebraCtx.clip();
  zebraCtx.drawImage(mascotImg, 0, 0, mw, mh);

  const result = { mw, mh, pedY, pedH, zebraH, pedestalCanvas, zebraCanvas };
  if (mascotSplitCache) {
    mascotSplitCache.set(mascotImg, result);
  }
  return result;
}

/**
 * Separates the stationary blue 3D cube face from the white "tita" lettering
 * using harmonic inpainting so only the "tita" text can beat independently.
 */
function getTitaCoreLayers(titaImg) {
  if (typeof document === 'undefined' || !titaImg) return null;
  if (titaCoreCache && titaCoreCache.has(titaImg)) {
    return titaCoreCache.get(titaImg);
  }

  const w = titaImg.naturalWidth || titaImg.width;
  const h = titaImg.naturalHeight || titaImg.height;
  if (!w || !h) return null;

  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w;
  baseCanvas.height = h;
  const baseCtx = baseCanvas.getContext('2d');
  if (!baseCtx) return null;

  baseCtx.drawImage(titaImg, 0, 0, w, h);

  let srcData;
  try {
    srcData = baseCtx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }

  const px = srcData.data;
  const total = w * h;
  const x0 = Math.max(2, Math.floor(w * 0.165));
  const x1 = Math.min(w - 3, Math.ceil(w * 0.835));
  const y0 = Math.max(2, Math.floor(h * 0.305));
  const y1 = Math.min(h - 3, Math.ceil(h * 0.715));

  const isText = new Uint8Array(total);
  for (let y = y0 + 2; y <= y1 - 2; y++) {
    for (let x = x0 + 2; x <= x1 - 2; x++) {
      const i = (y * w + x) * 4;
      if (px[i] > 118 && px[i + 1] > 175 && px[i + 3] > 80) {
        isText[y * w + x] = 1;
      }
    }
  }

  const dilated = new Uint8Array(total);
  const active = [];
  for (let y = y0 + 1; y <= y1 - 1; y++) {
    for (let x = x0 + 1; x <= x1 - 1; x++) {
      let hit = 0;
      for (let dy = -2; dy <= 2 && !hit; dy++) {
        const rowOffset = (y + dy) * w;
        for (let dx = -2; dx <= 2; dx++) {
          if (isText[rowOffset + x + dx]) {
            hit = 1;
            break;
          }
        }
      }
      if (hit) {
        const idx = y * w + x;
        dilated[idx] = 1;
        active.push(idx);
      }
    }
  }

  if (active.length === 0) return null;

  const bufR = new Float32Array(total);
  const bufG = new Float32Array(total);
  const bufB = new Float32Array(total);
  const vertR = new Float32Array(total);
  const vertG = new Float32Array(total);
  const vertB = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    bufR[i] = px[p];
    bufG[i] = px[p + 1];
    bufB[i] = px[p + 2];
    vertR[i] = px[p];
    vertG[i] = px[p + 1];
    vertB[i] = px[p + 2];
  }

  // Vertical linear fill initialization
  for (let x = x0 + 1; x <= x1 - 1; x++) {
    let y = y0 + 1;
    while (y <= y1 - 1) {
      if (dilated[y * w + x]) {
        const ya = y - 1;
        let yb = y;
        while (yb <= y1 - 1 && dilated[yb * w + x]) yb++;
        const pA = (ya * w + x) * 4;
        const pB = (yb * w + x) * 4;
        const span = Math.max(1, yb - ya);
        for (let yy = y; yy < yb; yy++) {
          const t = (yy - ya) / span;
          const idx = yy * w + x;
          vertR[idx] = px[pA] * (1 - t) + px[pB] * t;
          vertG[idx] = px[pA + 1] * (1 - t) + px[pB + 1] * t;
          vertB[idx] = px[pA + 2] * (1 - t) + px[pB + 2] * t;
        }
        y = yb;
      } else {
        y++;
      }
    }
  }

  // Blend with horizontal linear fill initialization
  for (let y = y0 + 1; y <= y1 - 1; y++) {
    let x = x0 + 1;
    while (x <= x1 - 1) {
      if (dilated[y * w + x]) {
        const xa = x - 1;
        let xb = x;
        while (xb <= x1 - 1 && dilated[y * w + xb]) xb++;
        const pA = (y * w + xa) * 4;
        const pB = (y * w + xb) * 4;
        const span = Math.max(1, xb - xa);
        for (let xx = x; xx < xb; xx++) {
          const t = (xx - xa) / span;
          const idx = y * w + xx;
          const hr = px[pA] * (1 - t) + px[pB] * t;
          const hg = px[pA + 1] * (1 - t) + px[pB + 1] * t;
          const hb = px[pA + 2] * (1 - t) + px[pB + 2] * t;
          bufR[idx] = 0.5 * (vertR[idx] + hr);
          bufG[idx] = 0.5 * (vertG[idx] + hg);
          bufB[idx] = 0.5 * (vertB[idx] + hb);
        }
        x = xb;
      } else {
        x++;
      }
    }
  }

  // Harmonic Gauss-Seidel smoothing across active text footprint
  for (let iter = 0; iter < 110; iter++) {
    for (let k = 0; k < active.length; k++) {
      const idx = active[k];
      bufR[idx] = 0.25 * (bufR[idx - 1] + bufR[idx + 1] + bufR[idx - w] + bufR[idx + w]);
      bufG[idx] = 0.25 * (bufG[idx - 1] + bufG[idx + 1] + bufG[idx - w] + bufG[idx + w]);
      bufB[idx] = 0.25 * (bufB[idx - 1] + bufB[idx + 1] + bufB[idx - w] + bufB[idx + w]);
    }
  }

  const textCanvas = document.createElement('canvas');
  textCanvas.width = w;
  textCanvas.height = h;
  const textCtx = textCanvas.getContext('2d');
  if (!textCtx) return null;

  const baseOut = baseCtx.createImageData(w, h);
  baseOut.data.set(px);
  const textOut = textCtx.createImageData(w, h);

  let sumW = 0;
  let sumX = 0;
  let sumY = 0;

  for (let k = 0; k < active.length; k++) {
    const idx = active[k];
    const p = idx * 4;
    baseOut.data[p] = Math.max(0, Math.min(255, Math.round(bufR[idx])));
    baseOut.data[p + 1] = Math.max(0, Math.min(255, Math.round(bufG[idx])));
    baseOut.data[p + 2] = Math.max(0, Math.min(255, Math.round(bufB[idx])));

    const denom = Math.max(40, 255 - bufR[idx]);
    const alpha = Math.max(0, Math.min(1, (px[p] - bufR[idx]) / denom));
    const aByte = Math.round(alpha * 255);
    if (aByte > 3) {
      textOut.data[p] = 255;
      textOut.data[p + 1] = 255;
      textOut.data[p + 2] = 255;
      textOut.data[p + 3] = aByte;
      const x = idx % w;
      const y = (idx - x) / w;
      sumW += alpha;
      sumX += x * alpha;
      sumY += y * alpha;
    }
  }

  baseCtx.putImageData(baseOut, 0, 0);
  textCtx.putImageData(textOut, 0, 0);

  const makeTextBloom = (color, blur) => {
    const c = document.createElement('canvas');
    c.width = w + TITA_BLOOM_PAD * 2;
    c.height = h + TITA_BLOOM_PAD * 2;
    const bCtx = c.getContext('2d');
    if (!bCtx) return null;
    bCtx.shadowColor = color;
    bCtx.shadowBlur = blur;
    bCtx.drawImage(textCanvas, TITA_BLOOM_PAD, TITA_BLOOM_PAD);
    return c;
  };

  const layers = {
    baseCanvas,
    textCanvas,
    textBloomLight: makeTextBloom('rgba(210, 248, 255, 1)', 12),
    textBloomCyan: makeTextBloom('rgba(125, 211, 252, 1)', 20),
    textCxRatio: sumW > 0 ? sumX / sumW / w : 0.4965,
    textCyRatio: sumW > 0 ? sumY / sumW / h : 0.512,
  };
  if (titaCoreCache) {
    titaCoreCache.set(titaImg, layers);
  }
  return layers;
}

/**
 * Smooth, continuous breathing curve (1 calm inhale-exhale cycle per loop, zero dead pause).
 */
function titaBreathingPulse(progress) {
  const wave = 0.5 - 0.5 * Math.cos(progress * Math.PI * 2);
  return Math.pow(wave, 1.15);
}

/**
 * Springy Q-bounce squash-and-stretch kinematics for phase p in [0, 1).
 */
function qBounceKinematics(p) {
  if (p < 0 || p > 0.72) {
    return { dy: 0, sx: 1, sy: 1, glow: 0 };
  }
  const u = p / 0.72;

  if (u < 0.16) {
    const t = u / 0.16;
    const c = Math.sin(t * Math.PI);
    return {
      dy: 2.6 * c,
      sx: 1 + 0.032 * c,
      sy: 1 - 0.028 * c,
      glow: 0.25 * c,
    };
  }

  if (u < 0.62) {
    const t = (u - 0.16) / 0.46;
    const s = Math.sin(t * Math.PI);
    const lift = Math.pow(s, 0.88);
    return {
      dy: -10.5 * lift,
      sx: 1 - 0.022 * s,
      sy: 1 + 0.036 * s,
      glow: lift,
    };
  }

  const t = (u - 0.62) / 0.38;
  const damp = Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) * (1 - 0.35 * t);
  return {
    dy: 2.4 * damp,
    sx: 1 + 0.024 * damp,
    sy: 1 - 0.02 * damp,
    glow: Math.max(0, 0.35 * Math.sin(t * Math.PI)),
  };
}

/**
 * Smooth beveled 3D crystal chevron/arrow integrated along elliptical orbits.
 */
function drawCrystalArrow(
  ctx,
  cx,
  cy,
  rx,
  ry,
  theta,
  size,
  direction,
  palette,
  transparentGif = false,
) {
  const x = cx + rx * Math.cos(theta);
  const y = cy + ry * Math.sin(theta);

  const tx = -rx * Math.sin(theta) * direction;
  const ty = ry * Math.cos(theta) * direction;
  const angle = Math.atan2(ty, tx);

  const depth = (Math.sin(theta) + 1) * 0.5;
  const scaleY = 0.54 + depth * 0.28;
  const scaleX = 0.86 + depth * 0.24;
  const extrude = 4.5 + depth * 5.5;

  const traceArrowShape = () => {
    ctx.beginPath();
    ctx.moveTo(size * 1.12, 0);
    ctx.lineTo(-size * 0.34, -size * 0.72);
    ctx.lineTo(-size * 0.12, -size * 0.26);
    ctx.lineTo(-size * 0.96, -size * 0.26);
    ctx.lineTo(-size * 0.76, 0);
    ctx.lineTo(-size * 0.96, size * 0.26);
    ctx.lineTo(-size * 0.12, size * 0.26);
    ctx.lineTo(-size * 0.34, size * 0.72);
    ctx.closePath();
  };

  ctx.save();
  ctx.translate(x, y);

  // Soft outer crystal aura (replaces expensive per-frame Gaussian shadowBlur)
  if (!transparentGif) {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(scaleX, scaleY);
    traceArrowShape();
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.stroke();
    ctx.restore();
  }

  // Translucent 3D side bevel
  ctx.save();
  ctx.translate(0, extrude);
  ctx.rotate(angle);
  ctx.scale(scaleX, scaleY);
  traceArrowShape();
  ctx.fillStyle = palette.side;
  ctx.fill();
  ctx.restore();

  // Glassy crystal top face
  ctx.save();
  ctx.rotate(angle);
  ctx.scale(scaleX, scaleY);
  traceArrowShape();
  const grad = ctx.createLinearGradient(-size, -size * 0.55, size, size * 0.55);
  grad.addColorStop(0, palette.topLight);
  grad.addColorStop(0.55, palette.topMid);
  grad.addColorStop(1, palette.topTip);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 1.05;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Smooth frosted-ice 3D crystal lozenge/diamond node resting on the main ring.
 */
function drawCrystalDiamond(ctx, cx, cy, rx, ry, theta, radius, transparentGif = false) {
  const x = cx + rx * Math.cos(theta);
  const y = cy + ry * Math.sin(theta);
  const depth = (Math.sin(theta) + 1) * 0.5;
  const s = radius * (0.76 + depth * 0.36);
  const sy = s * (0.48 + depth * 0.16);
  const thickness = 5 + depth * 6.5;

  ctx.save();
  ctx.translate(x, y);

  if (!transparentGif) {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.6);
    halo.addColorStop(0, 'rgba(125, 211, 252, 0.42)');
    halo.addColorStop(1, 'rgba(56, 168, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Left beveled facet
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.lineTo(0, sy);
  ctx.lineTo(0, sy + thickness);
  ctx.lineTo(-s, thickness);
  ctx.closePath();
  const leftFacet = ctx.createLinearGradient(-s, 0, 0, sy + thickness);
  leftFacet.addColorStop(0, 'rgba(84, 184, 255, 0.88)');
  leftFacet.addColorStop(1, 'rgba(46, 124, 252, 0.80)');
  ctx.fillStyle = leftFacet;
  ctx.fill();

  // Right beveled facet
  ctx.beginPath();
  ctx.moveTo(0, sy);
  ctx.lineTo(s, 0);
  ctx.lineTo(s, thickness);
  ctx.lineTo(0, sy + thickness);
  ctx.closePath();
  const rightFacet = ctx.createLinearGradient(0, sy, s, thickness);
  rightFacet.addColorStop(0, 'rgba(52, 162, 255, 0.86)');
  rightFacet.addColorStop(1, 'rgba(128, 212, 255, 0.82)');
  ctx.fillStyle = rightFacet;
  ctx.fill();

  // Frosted-ice crystal top face
  ctx.beginPath();
  ctx.moveTo(0, -sy);
  ctx.lineTo(s, 0);
  ctx.lineTo(0, sy);
  ctx.lineTo(-s, 0);
  ctx.closePath();
  const topGrad = ctx.createLinearGradient(-s, -sy, s, sy);
  topGrad.addColorStop(0, 'rgba(244, 251, 255, 0.96)');
  topGrad.addColorStop(0.5, 'rgba(162, 228, 255, 0.94)');
  topGrad.addColorStop(1, 'rgba(84, 170, 255, 0.90)');
  ctx.fillStyle = topGrad;
  ctx.fill();

  ctx.lineWidth = 1.05;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.84)';
  ctx.stroke();

  ctx.restore();
}

/**
 * Small faceted crystal cube orbiting along the delicate outer hairline track.
 */
function drawMicroCrystalCube(ctx, x, y, sz, isLavender, transparentGif = false) {
  ctx.save();
  ctx.translate(x, y);

  if (!transparentGif) {
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, sz * 1.9);
    glow.addColorStop(0, isLavender ? 'rgba(165, 180, 252, 0.45)' : 'rgba(125, 211, 252, 0.48)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, sz * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  const h = sz * 0.78;
  const w = sz * 0.95;
  const drop = sz * 0.56;

  // Lower left/right cube facets
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.lineTo(0, h * 0.65);
  ctx.lineTo(0, h * 0.65 + drop);
  ctx.lineTo(-w, drop);
  ctx.closePath();
  ctx.fillStyle = isLavender ? 'rgba(129, 140, 248, 0.85)' : 'rgba(56, 189, 248, 0.85)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, h * 0.65);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, drop);
  ctx.lineTo(0, h * 0.65 + drop);
  ctx.closePath();
  ctx.fillStyle = isLavender ? 'rgba(99, 102, 241, 0.82)' : 'rgba(37, 99, 235, 0.78)';
  ctx.fill();

  // Top face
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.65);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, h * 0.65);
  ctx.lineTo(-w, 0);
  ctx.closePath();
  const topGrad = ctx.createLinearGradient(-w, -h, w, h);
  topGrad.addColorStop(0, '#FFFFFF');
  topGrad.addColorStop(0.5, isLavender ? '#C7D2FE' : '#BAE6FD');
  topGrad.addColorStop(1, isLavender ? '#818CF8' : '#38BDF8');
  ctx.fillStyle = topGrad;
  ctx.fill();

  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.stroke();
  ctx.restore();
}

const MAIN_RING_CACHE = new Map();

function getMainRingGeometry(half) {
  const cached = MAIN_RING_CACHE.get(half);
  if (cached) return cached;

  const { cx, cy, rx, ry } = MAIN_RING;
  const startA = half === 'back' ? Math.PI : 0;
  const endA = half === 'back' ? Math.PI * 2 : Math.PI;
  const steps = 108;

  const outerPts = [];
  const innerPts = [];
  const skirtPts = [];

  for (let i = 0; i <= steps; i++) {
    const t = startA + ((endA - startA) * i) / steps;
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const depth = (sinT + 1) * 0.5;
    const radialHalf = 11.5 + depth * 11.5;
    const vertScale = 0.56 + depth * 0.34;
    const rxOut = rx + radialHalf;
    const ryOut = ry + radialHalf * vertScale;
    const rxIn = rx - radialHalf;
    const ryIn = ry - radialHalf * vertScale;
    const ox = cx + rxOut * cosT;
    const oy = cy + ryOut * sinT;
    const ix = cx + rxIn * cosT;
    const iy = cy + ryIn * sinT;
    outerPts.push([ox, oy]);
    innerPts.push([ix, iy]);
    skirtPts.push([ox, oy + (4.5 + depth * 5.5)]);
  }

  const geom = { startA, endA, steps, outerPts, innerPts, skirtPts };
  MAIN_RING_CACHE.set(half, geom);
  return geom;
}

const MAIN_RING_LAYER_CACHE = new Map();
const MAIN_RING_BOUNDS = { x: 160, y: 160, w: 1360, h: 540, scale: 2 };

function getMainRingBaseLayer(half) {
  if (typeof document === 'undefined') return null;
  const cached = MAIN_RING_LAYER_CACHE.get(half);
  if (cached) return cached;

  const { cx, cy, rx, ry } = MAIN_RING;
  const { startA, endA, steps, outerPts, innerPts, skirtPts } = getMainRingGeometry(half);
  const { x: bx, y: by, w: bw, h: bh, scale } = MAIN_RING_BOUNDS;

  const layer = document.createElement('canvas');
  layer.width = bw * scale;
  layer.height = bh * scale;
  const lctx = layer.getContext('2d');
  if (!lctx) return null;

  lctx.save();
  lctx.scale(scale, scale);
  lctx.translate(-bx, -by);

  // Translucent 3D side bevel (front half) — rich azure-to-sky crystal matching reference
  if (half === 'front') {
    lctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      if (i === 0) lctx.moveTo(outerPts[i][0], outerPts[i][1]);
      else lctx.lineTo(outerPts[i][0], outerPts[i][1]);
    }
    for (let i = steps; i >= 0; i--) {
      lctx.lineTo(skirtPts[i][0], skirtPts[i][1]);
    }
    lctx.closePath();
    const skirtGrad = lctx.createLinearGradient(cx - rx, cy, cx + rx, cy + ry);
    skirtGrad.addColorStop(0, 'rgba(92, 206, 255, 0.64)');
    skirtGrad.addColorStop(0.28, 'rgba(56, 168, 255, 0.72)');
    skirtGrad.addColorStop(0.55, 'rgba(68, 148, 255, 0.70)');
    skirtGrad.addColorStop(0.84, 'rgba(42, 128, 254, 0.76)');
    skirtGrad.addColorStop(1, 'rgba(91, 191, 255, 0.68)');
    lctx.fillStyle = skirtGrad;
    lctx.fill();
  }

  // Glassy semi-transparent top ribbon matching Figure 2 vibrant crystal azure sheen
  lctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    if (i === 0) lctx.moveTo(outerPts[i][0], outerPts[i][1]);
    else lctx.lineTo(outerPts[i][0], outerPts[i][1]);
  }
  for (let i = steps; i >= 0; i--) {
    lctx.lineTo(innerPts[i][0], innerPts[i][1]);
  }
  lctx.closePath();

  const bandGrad = lctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  if (half === 'back') {
    bandGrad.addColorStop(0, 'rgba(148, 232, 255, 0.64)');
    bandGrad.addColorStop(0.28, 'rgba(96, 202, 255, 0.60)');
    bandGrad.addColorStop(0.52, 'rgba(232, 248, 255, 0.76)');
    bandGrad.addColorStop(0.76, 'rgba(72, 164, 255, 0.64)');
    bandGrad.addColorStop(1, 'rgba(108, 194, 255, 0.66)');
  } else {
    bandGrad.addColorStop(0, 'rgba(154, 242, 255, 0.82)');
    bandGrad.addColorStop(0.24, 'rgba(98, 206, 255, 0.78)');
    bandGrad.addColorStop(0.5, 'rgba(236, 250, 255, 0.88)');
    bandGrad.addColorStop(0.74, 'rgba(65, 167, 254, 0.82)');
    bandGrad.addColorStop(1, 'rgba(104, 198, 255, 0.82)');
  }
  lctx.fillStyle = bandGrad;
  lctx.fill();

  // Delicate specular rim lines (subtle white sheen, no heavy cartoon stroke)
  lctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    if (i === 0) lctx.moveTo(outerPts[i][0], outerPts[i][1]);
    else lctx.lineTo(outerPts[i][0], outerPts[i][1]);
  }
  lctx.lineWidth = 1.4;
  lctx.strokeStyle = half === 'front' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 255, 255, 0.62)';
  lctx.stroke();

  lctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    if (i === 0) lctx.moveTo(innerPts[i][0], innerPts[i][1]);
    else lctx.lineTo(innerPts[i][0], innerPts[i][1]);
  }
  lctx.lineWidth = 1.1;
  lctx.strokeStyle = 'rgba(224, 247, 255, 0.68)';
  lctx.stroke();

  lctx.restore();

  const result = { layer, startA, endA };
  MAIN_RING_LAYER_CACHE.set(half, result);
  return result;
}

/**
 * Translucent icy-aqua glassy main orbital ring (front/back halves for clean 3D occlusion).
 */
function drawMainRingHalf(ctx, half, progress, pulse, transparentGif = false) {
  const { cx, cy, rx, ry } = MAIN_RING;
  const cachedBase = getMainRingBaseLayer(half);
  const startA = cachedBase ? cachedBase.startA : (half === 'back' ? Math.PI : 0);
  const endA = cachedBase ? cachedBase.endA : (half === 'back' ? Math.PI * 2 : Math.PI);

  ctx.save();

  // Subtle airy refraction sheen under the crystal ribbon
  if (!transparentGif) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, rx, ry, 0, startA, endA);
    ctx.lineWidth = half === 'front' ? 32 : 22;
    ctx.strokeStyle = `rgba(115, 198, 255, ${0.065 + pulse * 0.03})`;
    ctx.stroke();
  }

  if (cachedBase) {
    const { x: bx, y: by, w: bw, h: bh } = MAIN_RING_BOUNDS;
    ctx.drawImage(cachedBase.layer, bx, by, bw, bh);
  }

  // Flowing energy light streaks gliding smoothly inside the crystal ribbon
  // Drawn as continuous perspective-tapered filled ribbons (shared gradient per streak)
  // so there are no round-cap overlap dots, dashes, or aspect-ratio banding stripes.
  const numStreaks = 4;
  const arcLen = 0.54;
  const streakSamples = 36;
  const traceStreakRibbon = (t0, t1, aStart, totalLen, widthFactor) => {
    const segLen = t1 - t0;
    const steps = Math.max(4, Math.ceil((segLen / totalLen) * streakSamples));
    const outerPts = [];
    const innerPts = [];

    for (let k = 0; k <= steps; k++) {
      const t = t0 + (segLen * k) / steps;
      const u = Math.max(0, Math.min(1, (t - aStart) / totalLen));
      const sinT = Math.sin(t);
      const cosT = Math.cos(t);
      const depth = (sinT + 1) * 0.5;
      const radialHalf = 11.5 + depth * 11.5;
      const vertScale = 0.56 + depth * 0.34;
      const taper = Math.pow(u, widthFactor.exp);
      const rOffset = radialHalf * widthFactor.maxFrac * taper;

      outerPts.push([cx + (rx + rOffset) * cosT, cy + (ry + rOffset * vertScale) * sinT]);
      innerPts.push([cx + (rx - rOffset) * cosT, cy + (ry - rOffset * vertScale) * sinT]);
    }

    ctx.beginPath();
    for (let k = 0; k < outerPts.length; k++) {
      if (k === 0) ctx.moveTo(outerPts[k][0], outerPts[k][1]);
      else ctx.lineTo(outerPts[k][0], outerPts[k][1]);
    }
    for (let k = innerPts.length - 1; k >= 0; k--) {
      ctx.lineTo(innerPts[k][0], innerPts[k][1]);
    }
    ctx.closePath();
  };

  for (let s = 0; s < numStreaks; s++) {
    const rawHead = progress * (Math.PI * 0.5) + (s * Math.PI * 2) / numStreaks;
    const aStart = positiveMod(rawHead - arcLen, Math.PI * 2);
    const aEnd = aStart + arcLen;

    // Split cleanly at y = cy equator (multiples of Math.PI) so crossing front/back leaves zero seam
    const breaks = [aStart];
    const firstMultiple = Math.floor(aStart / Math.PI) + 1;
    for (let m = firstMultiple; m * Math.PI < aEnd; m++) {
      breaks.push(m * Math.PI);
    }
    breaks.push(aEnd);

    // Shared gradient along the full streak so both halves match seamlessly
    const tailX = cx + rx * Math.cos(aStart);
    const tailY = cy + ry * Math.sin(aStart);
    const headX = cx + rx * Math.cos(aEnd);
    const headY = cy + ry * Math.sin(aEnd);

    const outerGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
    outerGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    outerGrad.addColorStop(0.55, `rgba(224, 247, 255, ${0.22 + pulse * 0.08})`);
    outerGrad.addColorStop(1, `rgba(255, 255, 255, ${0.34 + pulse * 0.14})`);

    const coreGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    coreGrad.addColorStop(0.5, `rgba(255, 255, 255, ${0.38 + pulse * 0.12})`);
    coreGrad.addColorStop(1, `rgba(255, 255, 255, ${0.74 + pulse * 0.16})`);

    for (let i = 0; i < breaks.length - 1; i++) {
      const p0 = breaks[i];
      const p1 = breaks[i + 1];
      if (p1 - p0 < 1e-4) continue;
      const isFrontPt = Math.sin((p0 + p1) * 0.5) >= 0;
      if ((half === 'front' && !isFrontPt) || (half === 'back' && isFrontPt)) continue;

      traceStreakRibbon(p0, p1, aStart, arcLen, { maxFrac: 0.48, exp: 0.72 });
      ctx.fillStyle = outerGrad;
      ctx.fill();

      traceStreakRibbon(p0, p1, aStart, arcLen, { maxFrac: 0.22, exp: 0.9 });
      ctx.fillStyle = coreGrad;
      ctx.fill();
    }
  }

  // 4-fold crystal arrows rotating seamlessly
  const arrowCount = 4;
  for (let i = 0; i < arrowCount; i++) {
    const theta = positiveMod(
      progress * (Math.PI * 0.5) + (i * Math.PI * 2) / arrowCount,
      Math.PI * 2,
    );
    const inFront = theta >= 0 && theta <= Math.PI;
    if ((half === 'front' && inFront) || (half === 'back' && !inFront)) {
      drawCrystalArrow(
        ctx,
        cx,
        cy,
        rx,
        ry,
        theta,
        24,
        1,
        {
          topLight: '#EDF8FF',
          topMid: '#82D2FF',
          topTip: '#2E90FF',
          side: 'rgba(37, 114, 246, 0.78)',
        },
        transparentGif,
      );
    }
  }

  // 4-fold frosted crystal diamond nodes
  const diamondCount = 4;
  for (let i = 0; i < diamondCount; i++) {
    const theta = positiveMod(
      progress * (Math.PI * 0.5) + ((i + 0.5) * Math.PI * 2) / diamondCount,
      Math.PI * 2,
    );
    const inFront = theta >= 0 && theta <= Math.PI;
    if ((half === 'front' && inFront) || (half === 'back' && !inFront)) {
      drawCrystalDiamond(ctx, cx, cy, rx, ry, theta, 26, transparentGif);
    }
  }

  ctx.restore();
}

/**
 * Sleek translucent cobalt-cyan 3D curved bracket tracks hugging the central tita core.
 */
function drawInnerBracketsHalf(ctx, half, progress, transparentGif = false) {
  const { cx, cy, rx, ry } = INNER_BRACKET_RING;
  const baseRot = -progress * Math.PI;
  const bracketSpan = Math.PI * 0.52;
  const samples = 52;

  for (let b = 0; b < 2; b++) {
    const arcStart = baseRot + b * Math.PI;
    // Assign the entire continuous arc to back or front based on its midpoint.
    // Because bracketSpan (0.52π) is narrower than the clear side gaps around the central cube,
    // no arc can touch both the top-back and bottom-front of the cube simultaneously,
    // avoiding any split seam at the y = cy equator.
    const tMid = arcStart + bracketSpan * 0.5;
    const isFront = Math.sin(tMid) >= 0;
    if ((half === 'front' && !isFront) || (half === 'back' && isFront)) {
      continue;
    }

    const outer = [];
    const inner = [];
    const skirt = [];

    for (let i = 0; i <= samples; i++) {
      const t = arcStart + (bracketSpan * i) / samples;
      const depth = (Math.sin(t) + 1) * 0.5;
      const bandHalf = 9.5 + depth * 5.5;
      const ext = 7.5 + depth * 6.5;
      const ox = cx + (rx + bandHalf) * Math.cos(t);
      const oy = cy + (ry + bandHalf * 0.45) * Math.sin(t);
      const ix = cx + (rx - bandHalf) * Math.cos(t);
      const iy = cy + (ry - bandHalf * 0.45) * Math.sin(t);
      outer.push([ox, oy]);
      inner.push([ix, iy]);
      skirt.push([ox, oy + ext]);
    }

    // Cobalt-azure translucent 3D side wall
    ctx.beginPath();
    for (let i = 0; i < outer.length; i++) {
      if (i === 0) ctx.moveTo(outer[i][0], outer[i][1]);
      else ctx.lineTo(outer[i][0], outer[i][1]);
    }
    for (let i = skirt.length - 1; i >= 0; i--) {
      ctx.lineTo(skirt[i][0], skirt[i][1]);
    }
    ctx.closePath();
    const wallGrad = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy + ry);
    wallGrad.addColorStop(0, 'rgba(72, 152, 255, 0.84)');
    wallGrad.addColorStop(0.5, 'rgba(54, 128, 252, 0.86)');
    wallGrad.addColorStop(1, 'rgba(94, 184, 255, 0.82)');
    ctx.fillStyle = wallGrad;
    ctx.fill();

    // Icy sky-blue top track face
    ctx.beginPath();
    for (let i = 0; i < outer.length; i++) {
      if (i === 0) ctx.moveTo(outer[i][0], outer[i][1]);
      else ctx.lineTo(outer[i][0], outer[i][1]);
    }
    for (let i = inner.length - 1; i >= 0; i--) {
      ctx.lineTo(inner[i][0], inner[i][1]);
    }
    ctx.closePath();
    const topGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    topGrad.addColorStop(0, 'rgba(232, 247, 255, 0.94)');
    topGrad.addColorStop(0.48, 'rgba(138, 212, 255, 0.90)');
    topGrad.addColorStop(1, 'rgba(110, 172, 255, 0.90)');
    ctx.fillStyle = topGrad;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < outer.length; i++) {
      if (i === 0) ctx.moveTo(outer[i][0], outer[i][1]);
      else ctx.lineTo(outer[i][0], outer[i][1]);
    }
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.stroke();

    const tipTheta = positiveMod(arcStart, Math.PI * 2);
    drawCrystalArrow(
      ctx,
      cx,
      cy,
      rx,
      ry,
      tipTheta,
      18,
      -1,
      {
        topLight: '#EDF7FF',
        topMid: '#96CCFF',
        topTip: '#4B8BFF',
        side: 'rgba(46, 116, 248, 0.80)',
      },
      transparentGif,
    );
  }
}

/**
 * Airy dual hairline outer orbits + small faceted 3D crystal cubes (clean & lightweight).
 */
function drawOuterWireframeHalf(ctx, half, progress, transparentGif = false) {
  const startA = half === 'back' ? Math.PI : 0;
  const endA = half === 'back' ? Math.PI * 2 : Math.PI;

  ctx.save();

  // Secondary delicate hair-thin outer halo (soft pastel periwinkle-lavender matching upper pedestal & AI 目标)
  ctx.beginPath();
  ctx.ellipse(
    OUTER_WIRE_SECONDARY.cx,
    OUTER_WIRE_SECONDARY.cy,
    OUTER_WIRE_SECONDARY.rx,
    OUTER_WIRE_SECONDARY.ry,
    0,
    startA,
    endA,
  );
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = half === 'front' ? 'rgba(148, 168, 255, 0.56)' : 'rgba(176, 192, 255, 0.38)';
  ctx.stroke();

  // Primary crisp hairline track (clean sky-azure)
  ctx.beginPath();
  ctx.ellipse(
    OUTER_WIRE_PRIMARY.cx,
    OUTER_WIRE_PRIMARY.cy,
    OUTER_WIRE_PRIMARY.rx,
    OUTER_WIRE_PRIMARY.ry,
    0,
    startA,
    endA,
  );
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = half === 'front' ? 'rgba(72, 178, 255, 0.74)' : 'rgba(125, 196, 255, 0.56)';
  ctx.stroke();

  // Small faceted 3D crystal specks orbiting seamlessly on their respective outer hairline tracks
  // Each track hosts 2 symmetric opposite specks rotating -Math.PI per cycle so they never jump tracks on loop wrap.
  for (let i = 0; i < 2; i++) {
    const primaryTheta = positiveMod(-progress * Math.PI + i * Math.PI + 0.38, Math.PI * 2);
    const primaryInFront = primaryTheta >= 0 && primaryTheta <= Math.PI;
    if ((half === 'front' && primaryInFront) || (half === 'back' && !primaryInFront)) {
      const px = OUTER_WIRE_PRIMARY.cx + OUTER_WIRE_PRIMARY.rx * Math.cos(primaryTheta);
      const py = OUTER_WIRE_PRIMARY.cy + OUTER_WIRE_PRIMARY.ry * Math.sin(primaryTheta);
      const pDepth = (Math.sin(primaryTheta) + 1) * 0.5;
      drawMicroCrystalCube(ctx, px, py, 6.5 + pDepth * 3.8, false, transparentGif);
    }

    const secondaryTheta = positiveMod(
      -progress * Math.PI + (i + 0.5) * Math.PI + 0.38,
      Math.PI * 2,
    );
    const secondaryInFront = secondaryTheta >= 0 && secondaryTheta <= Math.PI;
    if ((half === 'front' && secondaryInFront) || (half === 'back' && !secondaryInFront)) {
      const sx = OUTER_WIRE_SECONDARY.cx + OUTER_WIRE_SECONDARY.rx * Math.cos(secondaryTheta);
      const sy = OUTER_WIRE_SECONDARY.cy + OUTER_WIRE_SECONDARY.ry * Math.sin(secondaryTheta);
      const sDepth = (Math.sin(secondaryTheta) + 1) * 0.5;
      drawMicroCrystalCube(ctx, sx, sy, 6.5 + sDepth * 3.8, true, transparentGif);
    }
  }

  ctx.restore();
}

/**
/**
 * Renders the new two-part crystal stage pedestals from stage-pedestals.png
 * (upper sapphire core pedestal + lower icy-blue glass platform), layered with
 * squashed glass reflections of AI 薪酬 / AI 项目 and a crisp glowing reflection
 * beneath the central tita block.
 */
function drawVibrantCrystalPedestals(
  ctx,
  pedestalsImg,
  pulse,
  compGlow,
  projGlow,
  transparentGif = false,
) {
  const pw = pedestalsImg.naturalWidth || 2048;
  const ph = pedestalsImg.naturalHeight || 1152;
  const scale = 1320 / 1604;
  const drawW = pw * scale;
  const drawH = ph * scale;
  const drawX = 839 - 1038 * scale;
  const drawY = 760 - 885 * scale;

  const deckCx = 836;
  const deckCy = 484;

  const platCx = 839;
  const platCy = 760;
  const platRx = 656;
  const platRy = 116;

  ctx.save();

  // 1. Subtle ground ambient glow beneath the central pedestal
  if (!transparentGif) {
    const pedShadow = ctx.createRadialGradient(deckCx, 608, 24, deckCx, 608, 280);
    pedShadow.addColorStop(0, 'rgba(59, 130, 246, 0.14)');
    pedShadow.addColorStop(0.55, 'rgba(56, 189, 248, 0.06)');
    pedShadow.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = pedShadow;
    ctx.beginPath();
    ctx.ellipse(deckCx, 610, 280, 60, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Draw the new watermark-free color-matched two-part stage pedestals image cleanly
  ctx.drawImage(pedestalsImg, drawX, drawY, drawW, drawH);

  // Subtle breathing glow on the upper tita pedestal matching the icy sky-blue + periwinkle palette
  ctx.save();
  const upperDeckGlow = ctx.createRadialGradient(deckCx, deckCy, 10, deckCx, deckCy, 148);
  upperDeckGlow.addColorStop(0, `rgba(42, 162, 255, ${0.26 + pulse * 0.14})`);
  upperDeckGlow.addColorStop(0.48, `rgba(96, 174, 255, ${0.18 + pulse * 0.1})`);
  upperDeckGlow.addColorStop(0.84, 'rgba(128, 146, 255, 0.14)');
  upperDeckGlow.addColorStop(1, 'rgba(128, 146, 255, 0)');
  ctx.fillStyle = upperDeckGlow;
  ctx.beginPath();
  ctx.ellipse(deckCx, deckCy, 152, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Clipped glass surface reflections on the lower platform
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(platCx, platCy, platRx - 4, platRy - 4, 0, 0, Math.PI * 2);
  ctx.clip();

  // Squashed mirror reflection of AI 薪酬 (amber/orange rounded-rect reflection)
  ctx.save();
  ctx.translate(547, 738);
  ctx.scale(1, 0.34);
  const compRef = ctx.createLinearGradient(0, -10, 0, 225);
  compRef.addColorStop(0, `rgba(245, 158, 11, ${0.3 + compGlow * 0.14})`);
  compRef.addColorStop(0.55, `rgba(251, 146, 60, ${0.14 + compGlow * 0.08})`);
  compRef.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = compRef;
  ctx.beginPath();
  ctx.roundRect(-120, 0, 240, 225, 40);
  ctx.fill();
  ctx.restore();

  // Squashed mirror reflection of AI 项目 (rose/pink rounded-rect reflection)
  ctx.save();
  ctx.translate(1168, 738);
  ctx.scale(1, 0.34);
  const projRef = ctx.createLinearGradient(0, -10, 0, 225);
  projRef.addColorStop(0, `rgba(244, 63, 94, ${0.3 + projGlow * 0.14})`);
  projRef.addColorStop(0.55, `rgba(236, 72, 153, ${0.14 + projGlow * 0.08})`);
  projRef.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = projRef;
  ctx.beginPath();
  ctx.roundRect(-120, 0, 240, 225, 40);
  ctx.fill();
  ctx.restore();

  // Central soft periwinkle-sky reflection pool under the upper pedestal
  const corePool = ctx.createRadialGradient(platCx, 762, 16, platCx, 770, 235);
  corePool.addColorStop(0, `rgba(122, 172, 255, ${0.26 + pulse * 0.12})`);
  corePool.addColorStop(0.55, 'rgba(148, 163, 255, 0.14)');
  corePool.addColorStop(1, 'rgba(120, 186, 255, 0)');
  ctx.fillStyle = corePool;
  ctx.beginPath();
  ctx.ellipse(platCx, 770, 235, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 4. Crisp glowing reflection directly beneath the central tita block on the upper pedestal
  const titaReflect = ctx.createRadialGradient(deckCx, deckCy + 2, 8, deckCx, deckCy + 2, 142);
  titaReflect.addColorStop(0, `rgba(224, 246, 255, ${0.72 + pulse * 0.18})`);
  titaReflect.addColorStop(0.45, 'rgba(90, 168, 255, 0.44)');
  titaReflect.addColorStop(1, 'rgba(118, 146, 255, 0)');
  ctx.fillStyle = titaReflect;
  ctx.beginPath();
  ctx.ellipse(deckCx, deckCy + 2, 144, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawUnifiedCoreRipples(ctx, progress, intensity, transparentGif = false) {
  const deckCx = 836;
  const deckCy = 484;
  const deckRx = 222;
  const deckRy = 48;

  const platCx = 839;
  const platCy = 760;
  const platRx = 656;
  const platRy = 116;

  const waveCount = 3;

  if (!transparentGif) {
    ctx.save();
    for (let w = 0; w < waveCount; w++) {
      const p = positiveMod(progress * 2 + w / waveCount);
      if (p > 0.34) continue;
      const ct = p / 0.34;
      const coreAlpha = Math.sin(ct * Math.PI) * 0.2 * intensity;
      const dischargeY = CORE.cy + 58 + ct * 42;
      const coreBurst = ctx.createRadialGradient(
        CORE.cx,
        dischargeY,
        6,
        CORE.cx,
        dischargeY,
        112 + ct * 28,
      );
      coreBurst.addColorStop(0, `rgba(224, 242, 254, ${coreAlpha})`);
      coreBurst.addColorStop(0.55, `rgba(129, 140, 248, ${coreAlpha * 0.52})`);
      coreBurst.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = coreBurst;
      ctx.beginPath();
      ctx.ellipse(CORE.cx, dischargeY, 112 + ct * 28, 34 + ct * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Upper sapphire-periwinkle crystal tier ripples
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(deckCx, deckCy, deckRx, deckRy, 0, 0, Math.PI * 2);
  ctx.clip();

  for (let w = 0; w < waveCount; w++) {
    const p = positiveMod(progress * 2 + w / waveCount);
    if (p <= 0.48) {
      const t = p / 0.48;
      const r = 0.1 + Math.pow(t, 0.84) * 0.92;
      const alpha = Math.sin(t * Math.PI) * 0.72 * intensity;

      ctx.beginPath();
      ctx.ellipse(deckCx, deckCy, deckRx * r, deckRy * r, 0, 0, Math.PI * 2);
      ctx.lineWidth = 7 - t * 3;
      ctx.strokeStyle = `rgba(96, 148, 255, ${alpha * 0.48})`;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(deckCx, deckCy, deckRx * r, deckRy * r, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = `rgba(232, 244, 255, ${alpha * 0.88})`;
      ctx.stroke();
    }
  }
  ctx.restore();

  if (!transparentGif) {
    ctx.save();
    for (let w = 0; w < waveCount; w++) {
      const p = positiveMod(progress * 2 + w / waveCount);
      if (p < 0.14 || p > 0.6) continue;
      const t = (p - 0.14) / 0.46;
      const bridgeAlpha = Math.sin(t * Math.PI) * 0.1 * intensity;
      const yTop = 530 + t * 85;
      const yBot = 635 + t * 85;
      const halfW = 180 + t * 80;

      const grad = ctx.createLinearGradient(deckCx, yTop, deckCx, yBot);
      grad.addColorStop(0, 'rgba(110, 148, 255, 0)');
      grad.addColorStop(0.48, `rgba(118, 174, 255, ${bridgeAlpha})`);
      grad.addColorStop(1, 'rgba(72, 164, 255, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(deckCx, (yTop + yBot) * 0.5, halfW, (yBot - yTop) * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Lower frosted crystal glass platform ripples (clearly visible sky-azure halo + crisp ice ring)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(platCx, platCy, platRx, platRy, 0, 0, Math.PI * 2);
  ctx.clip();

  for (let w = 0; w < waveCount; w++) {
    const p = positiveMod(progress * 2 + w / waveCount);
    if (p < 0.24) continue;
    const t = (p - 0.24) / 0.76;
    const r = 0.28 + Math.pow(t, 0.86) * 0.74;
    const alpha = Math.sin(t * Math.PI) * 0.62 * intensity;
    if (alpha <= 0.01) continue;

    ctx.beginPath();
    ctx.ellipse(platCx, platCy, platRx * r, platRy * r, 0, 0, Math.PI * 2);
    ctx.lineWidth = 8.5 - t * 3.5;
    ctx.strokeStyle = `rgba(76, 158, 255, ${alpha * 0.4})`;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(platCx, platCy, platRx * r, platRy * r, 0, 0, Math.PI * 2);
    ctx.lineWidth = 1.9 - t * 0.55;
    ctx.strokeStyle = `rgba(235, 247, 255, ${alpha * 0.84})`;
    ctx.stroke();
  }
  ctx.restore();
}

function drawOuterCubeWithBounce(
  ctx,
  img,
  cube,
  progress,
  bounceAmount,
  pulseIntensity,
  transparentGif = false,
) {
  const phase = positiveMod(progress - cube.waveOrder * 0.2 - 0.14);
  const k = qBounceKinematics(phase);
  const idleFloat = Math.sin(progress * Math.PI * 2 + cube.waveOrder * 1.25) * 1.3;

  const dy = k.dy * bounceAmount + idleFloat * bounceAmount;
  const sx = 1 + (k.sx - 1) * bounceAmount;
  const sy = 1 + (k.sy - 1) * bounceAmount;

  ctx.save();

  if (!transparentGif) {
    const shadowY = cube.y + cube.h + 12;
    const shadowScale = 1 - Math.max(0, -dy) * 0.012;
    const shadowAlpha = (0.09 - Math.max(0, -dy) * 0.003) * pulseIntensity;
    const shadowGrad = ctx.createRadialGradient(
      cube.cx,
      shadowY,
      4,
      cube.cx,
      shadowY,
      74 * shadowScale,
    );
    shadowGrad.addColorStop(0, `rgba(${cube.rgb}, ${shadowAlpha})`);
    shadowGrad.addColorStop(1, `rgba(${cube.rgb}, 0)`);
    ctx.save();
    ctx.translate(cube.cx, shadowY);
    ctx.scale(1, 0.2);
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 74 * shadowScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const pivotOffset = cube.h * 0.16;
  ctx.translate(cube.cx, cube.cy + pivotOffset + dy);
  ctx.scale(sx, sy);
  ctx.translate(0, -pivotOffset);

  if (!transparentGif) {
    const glowSprite = getSpriteGlowCanvas(img, cube.rgb, 10, CUBE_GLOW_PAD);
    if (glowSprite) {
      const iw = img.naturalWidth || img.width || cube.w;
      const ih = img.naturalHeight || img.height || cube.h;
      const padX = (CUBE_GLOW_PAD * cube.w) / iw;
      const padY = (CUBE_GLOW_PAD * cube.h) / ih;
      ctx.save();
      ctx.globalAlpha *= 0.24 + k.glow * 0.16;
      ctx.drawImage(
        glowSprite,
        -cube.w / 2 - padX,
        -cube.h / 2 - padY,
        cube.w + padX * 2,
        cube.h + padY * 2,
      );
      ctx.restore();
    }
  }
  ctx.drawImage(img, -cube.w / 2, -cube.h / 2, cube.w, cube.h);

  const sheen = ctx.createLinearGradient(-cube.w / 2, -cube.h / 2, cube.w / 3, cube.h / 4);
  sheen.addColorStop(0, `rgba(255, 255, 255, ${0.14 + k.glow * 0.1})`);
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.roundRect(-cube.w / 2 + 4, -cube.h / 2 + 4, cube.w - 8, cube.h - 8, 40);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the animated zebra mascot + its anchored 2-tier crystal pedestal on the left,
 * unified seamlessly with the Tita AI energy-core stage.
 */
function drawAnimatedZebraStage(
  ctx,
  mascotImg,
  progress,
  bounceAmount,
  pulseIntensity,
  transparentGif = false,
  mascotOptions = {},
  coreTarget = { x: 880, y: 386 },
  mascotPedestalImg = undefined,
) {
  const mw = mascotImg.naturalWidth || 1568;
  const mh = mascotImg.naturalHeight || 1632;

  // Placement in 1672x941 stage: positioned on the left in perspective
  const defaultDx = -18;
  const defaultDy = 338;
  const defaultScale = 0.268;
  const scale = mascotOptions.scale ?? defaultScale;
  const offsetX = mascotOptions.offsetX ?? 0;
  const offsetY = mascotOptions.offsetY ?? 0;
  const opacity = mascotOptions.opacity ?? 1;

  // Anchor around the zebra's pedestal feet center when scaling without explicit x/y
  const pivotX = 776;
  const pivotY = 1326;
  const hasExplicitPos = mascotOptions.x !== undefined || mascotOptions.y !== undefined;
  const dx =
    (hasExplicitPos
      ? (mascotOptions.x ?? defaultDx)
      : defaultDx + pivotX * (defaultScale - scale)) + offsetX;
  const dyBase =
    (hasExplicitPos
      ? (mascotOptions.y ?? defaultDy)
      : defaultDy + pivotY * (defaultScale - scale)) + offsetY;

  if (opacity <= 0) return;

  const coreBeat = Math.pow((Math.sin(progress * Math.PI * 2 * 2 - Math.PI / 2) + 1) * 0.5, 1.4);
  const sway = Math.sin(progress * Math.PI * 2);

  const zDy = -4.5 * coreBeat * bounceAmount;
  const zSx = 1 - 0.01 * coreBeat * bounceAmount;
  const zSy = 1 + 0.015 * coreBeat * bounceAmount;
  const zTilt = sway * 0.02 * bounceAmount;

  // Pedestal center in mascotImg (1568x1632) pixel coordinates
  const pedCx = 782;
  const pedCy = 1306;
  const pedRx = 542;
  const pedRy = 92;

  ctx.save();
  if (opacity < 1) {
    ctx.globalAlpha *= opacity;
  }
  ctx.save();
  ctx.translate(dx, dyBase);
  ctx.scale(scale, scale);

  // 1. Subtle ground glow beneath zebra's 2-tier pedestal
  if (!transparentGif) {
    const baseGlow = ctx.createRadialGradient(pedCx, 1520, 40, pedCx, 1520, 580);
    baseGlow.addColorStop(0, `rgba(56, 189, 248, ${(0.11 + coreBeat * 0.04) * pulseIntensity})`);
    baseGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = baseGlow;
    ctx.beginPath();
    ctx.ellipse(pedCx, 1520, 580, 110, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const mascotSplit = mascotPedestalImg ? null : getMascotSplitLayers(mascotImg);

  // 2. Stationary 2-tier crystal pedestal pass
  if (mascotPedestalImg) {
    const pedW = mascotPedestalImg.naturalWidth || 1505;
    const pedH = mascotPedestalImg.naturalHeight || 1566;
    // Align top crystal disc (cx=750, cy=1254, rx=518) seamlessly to (pedCx=782, pedCy=1306, pedRx=542)
    const pedAlignScale = pedRx / 518;
    const pedDrawW = pedW * pedAlignScale;
    const pedDrawH = pedH * pedAlignScale;
    const pedDrawX = pedCx - 750 * pedAlignScale;
    const pedDrawY = pedCy - 1254 * pedAlignScale;
    ctx.drawImage(mascotPedestalImg, pedDrawX, pedDrawY, pedDrawW, pedDrawH);
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(pivotX, 1318, 210, 32, 0, 0, Math.PI * 2);
    const patchGrad = ctx.createLinearGradient(pivotX, 1286, pivotX, 1350);
    patchGrad.addColorStop(0, '#DFF1FF');
    patchGrad.addColorStop(1, '#BEE2FE');
    ctx.fillStyle = patchGrad;
    ctx.fill();
    ctx.restore();

    if (mascotSplit) {
      ctx.drawImage(mascotSplit.pedestalCanvas, 0, mascotSplit.pedY, mw, mascotSplit.pedH);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 1212);
      ctx.lineTo(568, 1212);
      ctx.lineTo(568, 1336);
      ctx.lineTo(1006, 1336);
      ctx.lineTo(1006, 1212);
      ctx.lineTo(mw, 1212);
      ctx.lineTo(mw, mh);
      ctx.lineTo(0, mh);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(mascotImg, 0, 0, mw, mh);
      ctx.restore();
    }
  }

  // 3. Synced crystal ripples + subtle dynamic hoof contact shadows on the pedestal top disc
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(pedCx, pedCy, pedRx, pedRy, 0, 0, Math.PI * 2);
  ctx.clip();

  const waveCount = 2;
  for (let w = 0; w < waveCount; w++) {
    const p = positiveMod(progress * 2 + w / waveCount);
    if (p > 0.68) continue;
    const t = p / 0.68;
    const r = 0.22 + Math.pow(t, 0.85) * 0.78;
    const alpha = Math.sin(t * Math.PI) * 0.48 * pulseIntensity;
    if (alpha <= 0.01) continue;

    ctx.beginPath();
    ctx.ellipse(pedCx, pedCy, pedRx * r, pedRy * r, 0, 0, Math.PI * 2);
    ctx.lineWidth = 9 - t * 4;
    ctx.strokeStyle = `rgba(125, 185, 255, ${alpha * 0.38})`;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(pedCx, pedCy, pedRx * r, pedRy * r, 0, 0, Math.PI * 2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = `rgba(235, 246, 255, ${alpha * 0.76})`;
    ctx.stroke();
  }

  if (mascotPedestalImg) {
    const liftFactor = 1 - Math.min(0.42, Math.abs(zDy) * 0.08);
    const footShadows = [
      { x: 666 + sway * 4 * bounceAmount, y: 1323, rx: 48 * liftFactor, ry: 9.5 * liftFactor },
      { x: 922 + sway * 4 * bounceAmount, y: 1318, rx: 46 * liftFactor, ry: 9 * liftFactor },
    ];
    for (let fs = 0; fs < footShadows.length; fs++) {
      const sItem = footShadows[fs];
      ctx.save();
      ctx.translate(sItem.x, sItem.y);
      ctx.scale(1, sItem.ry / Math.max(1, sItem.rx));
      const sGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, sItem.rx);
      sGrad.addColorStop(0, `rgba(24, 72, 152, ${0.18 * liftFactor})`);
      sGrad.addColorStop(0.6, `rgba(42, 98, 192, ${0.08 * liftFactor})`);
      sGrad.addColorStop(1, 'rgba(56, 130, 246, 0)');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(0, 0, sItem.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();

  // 4. Animated zebra mascot with body hop + sway
  ctx.save();
  ctx.translate(pivotX, pivotY + zDy / scale);
  ctx.rotate(zTilt);
  ctx.scale(zSx, zSy);
  ctx.translate(-pivotX, -pivotY);

  if (mascotPedestalImg) {
    ctx.drawImage(mascotImg, 0, 0, mw, mh);
  } else if (mascotSplit) {
    ctx.drawImage(mascotSplit.zebraCanvas, 0, 0, mw, mascotSplit.zebraH);
  } else {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(mw, 0);
    ctx.lineTo(mw, 1212);
    ctx.lineTo(1006, 1212);
    ctx.lineTo(1006, 1337);
    ctx.lineTo(568, 1337);
    ctx.lineTo(568, 1212);
    ctx.lineTo(0, 1212);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(mascotImg, 0, 0, mw, mh);
    ctx.restore();
  }

  // Pupil sparkle / happy eye glint reacting to core energy
  ctx.save();
  const glintAlpha = 0.65 + coreBeat * 0.35;
  ctx.fillStyle = `rgba(255, 255, 255, ${glintAlpha})`;
  ctx.beginPath();
  ctx.arc(677, 618, 9 + coreBeat * 3, 0, Math.PI * 2);
  ctx.arc(884, 564, 8 + coreBeat * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Fingertip energy sheen
  if (!transparentGif) {
    const fx = 1257;
    const fy = 582;
    const tipGlow = ctx.createRadialGradient(fx, fy, 6, fx, fy, 96 + coreBeat * 28);
    tipGlow.addColorStop(0, `rgba(224, 250, 255, ${(0.36 + coreBeat * 0.24) * pulseIntensity})`);
    tipGlow.addColorStop(0.5, `rgba(56, 189, 248, ${(0.16 + coreBeat * 0.12) * pulseIntensity})`);
    tipGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(fx, fy, 96 + coreBeat * 28, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // restore mascot transform
  ctx.restore();

  // 6. Floating energy sparks gliding from the zebra's pointing fingertip into the energy core
  if (!transparentGif) {
    const startX = dx + 1260 * scale;
    const startY = dyBase + 575 * scale + zDy * 0.65;
    const endX = coreTarget.x;
    const endY = coreTarget.y;

    for (let s = 0; s < 3; s++) {
      const t = positiveMod(progress * 2 + s / 3);
      const ease = t * (2 - t);
      const sx = startX + (endX - startX) * ease;
      const sy = startY + (endY - startY) * ease - Math.sin(t * Math.PI) * 28;
      const alpha = Math.sin(t * Math.PI) * 0.85 * pulseIntensity;
      const rad = 2.6 + Math.sin(t * Math.PI) * 2.2;

      const spGlow = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, rad * 3.4);
      spGlow.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      spGlow.addColorStop(0.45, `rgba(103, 232, 249, ${alpha * 0.72})`);
      spGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = spGlow;
      ctx.beginPath();
      ctx.arc(sx, sy, rad * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Renders the core orbital stage inside the 1672x941 coordinate space.
 */
function renderEnergyCoreStage(ctx, assets, progress, options) {
  const pulseIntensity = options.pulseIntensity ?? 1;
  const bounceAmount = options.bounceAmount ?? 1;
  const transparentGif = options.exportMode === 'transparent-gif';
  const showMascot = (options.showMascot ?? true) && Boolean(assets.mascot);

  const breath = titaBreathingPulse(progress);
  const coreBeat = 0.14 + 0.86 * breath;

  // 1. Back outer delicate hairline orbits
  drawOuterWireframeHalf(ctx, 'back', progress, transparentGif);

  // 2. Soft breathing aura directly under tita
  if (!transparentGif) {
    const coreGlowR = 148 + coreBeat * 24;
    const coreGlow = ctx.createRadialGradient(
      CORE.cx,
      CORE.cy + 26,
      16,
      CORE.cx,
      CORE.cy + 26,
      coreGlowR,
    );
    coreGlow.addColorStop(0, `rgba(186, 244, 255, ${(0.08 + coreBeat * 0.12) * pulseIntensity})`);
    coreGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(CORE.cx, CORE.cy + 26, coreGlowR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Back half of the translucent glassy main orbital ring
  drawMainRingHalf(ctx, 'back', progress, coreBeat * pulseIntensity, transparentGif);

  // 4. Inner luminous icy-white/blue elliptical halo behind tita
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(
    INNER_HALO_RING.cx,
    INNER_HALO_RING.cy,
    INNER_HALO_RING.rx,
    INNER_HALO_RING.ry,
    0,
    0,
    Math.PI * 2,
  );
  const haloGrad = ctx.createLinearGradient(
    INNER_HALO_RING.cx - INNER_HALO_RING.rx,
    INNER_HALO_RING.cy,
    INNER_HALO_RING.cx + INNER_HALO_RING.rx,
    INNER_HALO_RING.cy,
  );
  haloGrad.addColorStop(0, 'rgba(147, 197, 253, 0.42)');
  haloGrad.addColorStop(0.5, `rgba(186, 230, 253, ${0.55 + coreBeat * 0.18})`);
  haloGrad.addColorStop(1, 'rgba(147, 197, 253, 0.42)');
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = haloGrad;
  ctx.stroke();
  ctx.restore();

  // 5. Crystal mirror lower platform + two-tier periwinkle-sky central pedestal
  const compPhase = positiveMod(progress - OUTER_CUBES[3].waveOrder * 0.2 - 0.14);
  const projPhase = positiveMod(progress - OUTER_CUBES[2].waveOrder * 0.2 - 0.14);
  drawVibrantCrystalPedestals(
    ctx,
    assets.pedestals,
    coreBeat * pulseIntensity,
    qBounceKinematics(compPhase).glow,
    qBounceKinematics(projPhase).glow,
    transparentGif,
  );

  // 6. Energy ripples expanding outward from the tita core across both tiers
  drawUnifiedCoreRipples(ctx, progress, pulseIntensity, transparentGif);

  // 7. Back half of inner 3D curved bracket tracks
  drawInnerBracketsHalf(ctx, 'back', progress, transparentGif);

  // 8. Back 3 outer modules (AI 目标, AI 执行, AI 绩效)
  drawOuterCubeWithBounce(
    ctx,
    assets.cubes.goal,
    OUTER_CUBES[0],
    progress,
    bounceAmount,
    pulseIntensity,
    transparentGif,
  );
  drawOuterCubeWithBounce(
    ctx,
    assets.cubes.exec,
    OUTER_CUBES[4],
    progress,
    bounceAmount,
    pulseIntensity,
    transparentGif,
  );
  drawOuterCubeWithBounce(
    ctx,
    assets.cubes.perf,
    OUTER_CUBES[1],
    progress,
    bounceAmount,
    pulseIntensity,
    transparentGif,
  );

  // 9. Stationary blue central cube with calm, organic breathing glow (pre-baked sprites, zero shadowBlur)
  const titaLayers = getTitaCoreLayers(assets.tita);
  const glowBreath = 0.15 + 0.85 * breath;
  const baseSprite = titaLayers ? titaLayers.baseCanvas : assets.tita;

  ctx.save();
  ctx.translate(CORE.cx, CORE.cy);

  if (!transparentGif) {
    const baseGlow = getSpriteGlowCanvas(baseSprite, '56, 189, 248', 16, CUBE_GLOW_PAD);
    if (baseGlow) {
      const bw = baseSprite.naturalWidth || baseSprite.width || CORE.w;
      const bh = baseSprite.naturalHeight || baseSprite.height || CORE.h;
      const padX = (CUBE_GLOW_PAD * CORE.w) / bw;
      const padY = (CUBE_GLOW_PAD * CORE.h) / bh;
      ctx.save();
      ctx.globalAlpha *= Math.min(0.65, (0.18 + glowBreath * 0.32) * pulseIntensity);
      ctx.drawImage(
        baseGlow,
        -CORE.w / 2 - padX,
        -CORE.h / 2 - padY,
        CORE.w + padX * 2,
        CORE.h + padY * 2,
      );
      ctx.restore();
    }
  }
  ctx.drawImage(baseSprite, -CORE.w / 2, -CORE.h / 2, CORE.w, CORE.h);

  // Soft breathing radial illumination across the blue cube face behind "tita"
  const facePulse = ctx.createRadialGradient(0, 0, 8, 0, 0, 128);
  facePulse.addColorStop(0, `rgba(224, 250, 255, ${Math.min(0.42, glowBreath * 0.3 * pulseIntensity)})`);
  facePulse.addColorStop(0.55, `rgba(56, 189, 248, ${Math.min(0.24, glowBreath * 0.15 * pulseIntensity)})`);
  facePulse.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = facePulse;
  ctx.beginPath();
  ctx.roundRect(-CORE.w / 2, -CORE.h / 2, CORE.w, CORE.h, 40);
  ctx.fill();

  if (titaLayers) {
    ctx.save();
    if (!transparentGif) {
      const tw = titaLayers.textCanvas.width || CORE.w;
      const th = titaLayers.textCanvas.height || CORE.h;
      const padX = (TITA_BLOOM_PAD * CORE.w) / tw;
      const padY = (TITA_BLOOM_PAD * CORE.h) / th;
      if (titaLayers.textBloomCyan) {
        ctx.globalAlpha = Math.min(0.85, glowBreath * 0.55 * pulseIntensity);
        ctx.drawImage(
          titaLayers.textBloomCyan,
          -CORE.w / 2 - padX,
          -CORE.h / 2 - padY,
          CORE.w + padX * 2,
          CORE.h + padY * 2,
        );
      }
      if (titaLayers.textBloomLight) {
        ctx.globalAlpha = Math.min(0.95, glowBreath * 0.82 * pulseIntensity);
        ctx.drawImage(
          titaLayers.textBloomLight,
          -CORE.w / 2 - padX,
          -CORE.h / 2 - padY,
          CORE.w + padX * 2,
          CORE.h + padY * 2,
        );
      }
    }
    ctx.globalAlpha = 1;
    ctx.drawImage(
      titaLayers.textCanvas,
      -CORE.w / 2,
      -CORE.h / 2,
      CORE.w,
      CORE.h,
    );
    ctx.restore();
  }
  ctx.restore();

  // 10. Front brackets, main orbital ring, and outer hairline orbits
  drawInnerBracketsHalf(ctx, 'front', progress, transparentGif);
  drawMainRingHalf(ctx, 'front', progress, coreBeat * pulseIntensity, transparentGif);
  drawOuterWireframeHalf(ctx, 'front', progress, transparentGif);

  // 11. Front 2 outer modules (AI 薪酬, AI 项目)
  drawOuterCubeWithBounce(
    ctx,
    assets.cubes.comp,
    OUTER_CUBES[3],
    progress,
    bounceAmount,
    pulseIntensity,
    transparentGif,
  );
  drawOuterCubeWithBounce(
    ctx,
    assets.cubes.proj,
    OUTER_CUBES[2],
    progress,
    bounceAmount,
    pulseIntensity,
    transparentGif,
  );
}

const DEFAULT_MASCOT_CYCLE_MS = 2800 / 0.75;
const DEFAULT_MASCOT_BOUNCE = 1;
const DEFAULT_MASCOT_PULSE = 1;

/**
 * Renders one seamless loop frame at `progress` ∈ [0, 1) onto `ctx`.
 */
export function renderTitaEnergyFrame(
  ctx,
  assets,
  width,
  height,
  progress,
  options = { background: 'white' },
) {
  const pulseIntensity = options.pulseIntensity ?? 1;
  const bounceAmount = options.bounceAmount ?? 1;
  const transparentGif = options.exportMode === 'transparent-gif';
  const showMascot = (options.showMascot ?? true) && Boolean(assets.mascot);

  const sceneScale = options.scale ?? 1;
  const sceneOffsetX = options.offsetX ?? 0;
  const sceneOffsetY = options.offsetY ?? 0;

  const mascotOpts = options.mascot ?? {};
  const stageOpts = options.stage ?? {};
  const mascotProgress = options.mascotProgress ?? mascotOpts.progress ?? progress;
  const mascotBounceAmount =
    options.mascotBounceAmount ?? mascotOpts.bounceAmount ?? DEFAULT_MASCOT_BOUNCE;
  const mascotPulseIntensity =
    options.mascotPulseIntensity ?? mascotOpts.pulseIntensity ?? DEFAULT_MASCOT_PULSE;

  const baseStageX = showMascot ? 268 : 0;
  const baseStageY = showMascot ? 44 : 0;
  const baseStageScale = showMascot ? 0.88 : 1;
  const stageScale = stageOpts.scale ?? baseStageScale;
  const stageOffsetX = stageOpts.offsetX ?? 0;
  const stageOffsetY = stageOpts.offsetY ?? 0;
  const stageOpacity = stageOpts.opacity ?? 1;
  const hasExplicitStagePos = stageOpts.x !== undefined || stageOpts.y !== undefined;

  // Keep stage centered on the core when scaling unless explicit top-left x/y are provided
  const stageAnchorX = 839;
  const stageAnchorY = 440;
  const stageX =
    (hasExplicitStagePos
      ? (stageOpts.x ?? baseStageX)
      : baseStageX + stageAnchorX * (baseStageScale - stageScale)) + stageOffsetX;
  const stageY =
    (hasExplicitStagePos
      ? (stageOpts.y ?? baseStageY)
      : baseStageY + stageAnchorY * (baseStageScale - stageScale)) + stageOffsetY;

  const coreTarget = {
    x: stageX + (CORE.cx - 140) * stageScale,
    y: stageY + CORE.cy * stageScale,
  };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, width, height);

  if (options.background === 'white') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.save();
  ctx.scale(width / STAGE_WIDTH, height / STAGE_HEIGHT);

  if (sceneScale !== 1 || sceneOffsetX !== 0 || sceneOffsetY !== 0) {
    ctx.translate(STAGE_WIDTH * 0.5 + sceneOffsetX, STAGE_HEIGHT * 0.5 + sceneOffsetY);
    ctx.scale(sceneScale, sceneScale);
    ctx.translate(-STAGE_WIDTH * 0.5, -STAGE_HEIGHT * 0.5);
  }

  // 1. Render zebra mascot first (positioned further back on the left plane)
  if (showMascot && assets.mascot) {
    drawAnimatedZebraStage(
      ctx,
      assets.mascot,
      mascotProgress,
      mascotBounceAmount,
      mascotPulseIntensity,
      transparentGif,
      mascotOpts,
      coreTarget,
      assets.mascotPedestal,
    );
  }

  // 2. Render core stage in foreground
  if (stageOpacity > 0) {
    ctx.save();
    if (stageOpacity < 1) {
      ctx.globalAlpha *= stageOpacity;
    }
    ctx.translate(stageX, stageY);
    ctx.scale(stageScale, stageScale);
    renderEnergyCoreStage(ctx, assets, progress, options);
    ctx.restore();
  }

  ctx.restore();
}

function loadImageAsset(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load stage asset: ${src}`));
    img.src = src;
  });
}

/**
 * Zero-dependency Retina-aware 60fps Canvas controller for mounting directly
 * onto any frontend webpage (React, Vue, or plain HTML).
 *
 * Supported style & layout options:
 * - scale, offsetX, offsetY: overall scene zoom & translation (in 1672x941 stage coordinates)
 * - mascot: { x, y, offsetX, offsetY, scale, opacity }
 * - stage:  { x, y, offsetX, offsetY, scale, opacity }
 * - maxDpr: max devicePixelRatio cap (default 2)
 * - style:  inline CSS styles applied directly to the <canvas> element
 */
export async function mountTitaEnergyCanvas(canvas, options = {}) {
  const baseUrl = (options.assetBaseUrl ?? '/animated-stage').replace(/\/$/, '');
  const baseCycleMs = options.baseCycleMs ?? 2800;

  let currentOptions = {
    background: options.background ?? 'transparent',
    pulseIntensity: options.pulseIntensity ?? 1,
    bounceAmount: options.bounceAmount ?? 1,
    showMascot: options.showMascot ?? true,
    scale: options.scale ?? 1,
    offsetX: options.offsetX ?? 0,
    offsetY: options.offsetY ?? 0,
    mascot: options.mascot ? { ...options.mascot } : undefined,
    stage: options.stage ? { ...options.stage } : undefined,
    maxDpr: options.maxDpr ?? 2,
  };

  if (options.style && typeof options.style === 'object') {
    Object.assign(canvas.style, options.style);
  }

  let currentSpeed = options.speed ?? 0.75;
  let isPlaying =
    options.respectReducedMotion !== false &&
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? false
      : (options.autoPlay ?? true);

  const loaders = [
    loadImageAsset(`${baseUrl}/stage-pedestals.png`),
    loadImageAsset(`${baseUrl}/cube-tita.png`),
    loadImageAsset(`${baseUrl}/cube-goal.png`),
    loadImageAsset(`${baseUrl}/cube-perf.png`),
    loadImageAsset(`${baseUrl}/cube-proj.png`),
    loadImageAsset(`${baseUrl}/cube-comp.png`),
    loadImageAsset(`${baseUrl}/cube-exec.png`),
    options.showMascot === false
      ? loadImageAsset(`${baseUrl}/mascot-zebra.png`).catch(() => undefined)
      : loadImageAsset(`${baseUrl}/mascot-zebra.png`),
    options.showMascot === false
      ? loadImageAsset(`${baseUrl}/mascot-pedestal.png`).catch(() => undefined)
      : loadImageAsset(`${baseUrl}/mascot-pedestal.png`),
  ];

  const [pedestals, tita, goal, perf, proj, comp, exec, mascot, mascotPedestal] =
    await Promise.all(loaders);

  const assets = {
    pedestals,
    tita,
    mascot,
    mascotPedestal,
    cubes: { goal, perf, proj, comp, exec },
  };

  let destroyed = false;
  let rafId = 0;
  let phase = 0;
  let mascotPhase = 0;
  let lastTime = null;

  const renderCurrentFrame = () => {
    if (destroyed) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      renderTitaEnergyFrame(ctx, assets, canvas.width, canvas.height, phase, {
        ...currentOptions,
        mascotProgress: currentOptions.mascotProgress ?? mascotPhase,
        exportMode: 'preview',
      });
    }
  };

  const syncCanvasResolution = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, currentOptions.maxDpr || 2);
    const targetW = Math.max(STAGE_WIDTH, Math.round((rect.width || 800) * dpr));
    const targetH = Math.round((targetW * STAGE_HEIGHT) / STAGE_WIDTH);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      if (!isPlaying) renderCurrentFrame();
    }
  };

  syncCanvasResolution();
  renderCurrentFrame();

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncCanvasResolution);
    resizeObserver.observe(canvas);
  }

  const drawFrame = (now) => {
    if (destroyed || !isPlaying) {
      rafId = 0;
      return;
    }
    if (lastTime !== null) {
      const dt = Math.min(100, now - lastTime);
      phase = (phase + dt / (baseCycleMs / currentSpeed)) % 1;
      mascotPhase = (mascotPhase + dt / DEFAULT_MASCOT_CYCLE_MS) % 1;
    }
    lastTime = now;
    renderCurrentFrame();
    rafId = window.requestAnimationFrame(drawFrame);
  };

  const startLoop = () => {
    if (!destroyed && isPlaying && rafId === 0 && (typeof document === 'undefined' || !document.hidden)) {
      lastTime = null;
      rafId = window.requestAnimationFrame(drawFrame);
    }
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTime = null;
  };

  const handleVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.hidden) {
      stopLoop();
    } else if (isPlaying) {
      startLoop();
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  if (isPlaying) {
    startLoop();
  }

  return {
    play() {
      isPlaying = true;
      startLoop();
    },
    pause() {
      isPlaying = false;
      stopLoop();
      renderCurrentFrame();
    },
    setSpeed(nextSpeed) {
      currentSpeed = nextSpeed;
    },
    setOptions(nextOptions = {}) {
      if (nextOptions.speed !== undefined) {
        currentSpeed = nextOptions.speed;
      }
      if (nextOptions.style && typeof nextOptions.style === 'object') {
        Object.assign(canvas.style, nextOptions.style);
      }
      currentOptions = {
        ...currentOptions,
        ...nextOptions,
        mascot: nextOptions.mascot
          ? { ...(currentOptions.mascot ?? {}), ...nextOptions.mascot }
          : currentOptions.mascot,
        stage: nextOptions.stage
          ? { ...(currentOptions.stage ?? {}), ...nextOptions.stage }
          : currentOptions.stage,
      };
      if (nextOptions.maxDpr !== undefined) {
        syncCanvasResolution();
      }
      if (!isPlaying) {
        renderCurrentFrame();
      }
    },
    destroy() {
      destroyed = true;
      stopLoop();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      if (resizeObserver) resizeObserver.disconnect();
    },
  };
}
