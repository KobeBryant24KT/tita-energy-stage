import { useEffect, useRef, useState } from 'react';

export default function GroundHaloDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imageReady, setImageReady] = useState(false);
  const [glowIntensity, setGlowIntensity] = useState(1.15);
  const [haloSpread, setHaloSpread] = useState(1.1);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.src = '/animated-stage/stage-pedestals.png';
    img.onload = () => {
      if (!active) return;
      imgRef.current = img;
      setImageReady(true);
    };
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imageReady) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // 1. Background soft blue radial ambient matching original design card
    const bgGrad = ctx.createRadialGradient(w * 0.45, h * 0.5, 50, w * 0.48, h * 0.52, w * 0.55);
    bgGrad.addColorStop(0, '#F5FAFF');
    bgGrad.addColorStop(0.5, '#EAF3FF');
    bgGrad.addColorStop(1, '#D5E6FE');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.59;
    const rx = 280 * haloSpread;
    const ry = 84;

    // 2. Multi-layer environmental floor glow surrounding the big stage pedestal (as seen in original UI)
    const outerGlow = ctx.createRadialGradient(cx, cy + 12, 10, cx, cy + 12, rx * 1.55);
    outerGlow.addColorStop(0, `rgba(125, 211, 252, ${0.42 * glowIntensity})`);
    outerGlow.addColorStop(0.5, `rgba(56, 189, 248, ${0.18 * glowIntensity})`);
    outerGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 14, rx * 1.45, ry * 1.65, 0, 0, Math.PI * 2);
    ctx.fill();

    const innerPool = ctx.createRadialGradient(cx, cy + 6, 8, cx, cy + 6, rx * 0.95);
    innerPool.addColorStop(0, `rgba(224, 248, 255, ${0.75 * glowIntensity})`);
    innerPool.addColorStop(0.4, `rgba(96, 192, 255, ${0.45 * glowIntensity})`);
    innerPool.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = innerPool;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, rx * 0.95, ry * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Draw stage pedestals image precisely on top
    const drawW = 740;
    const drawH = (img.naturalHeight / img.naturalWidth) * drawW;
    const drawX = cx - drawW * 0.5;
    const drawY = cy - drawH * 0.73;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }, [glowIntensity, haloSpread, imageReady]);

  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">✨ 原版底座四周环境光晕与地面层次 Demo</h3>
          <p className="text-xs text-slate-500">
            还原原设计图中大底座四周向外扩散、与浅蓝色背景融为一体的晶体冰蓝发光底座效果。
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-6">
        <canvas
          ref={canvasRef}
          width={800}
          height={400}
          className="h-auto w-full max-w-[720px] rounded-lg shadow-sm"
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
        <label className="flex items-center gap-3">
          <span className="w-20 text-slate-600">光晕强度:</span>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.05}
            value={glowIntensity}
            onChange={(e) => setGlowIntensity(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-blue-600"
          />
          <span className="w-12 text-right font-mono tabular-nums text-slate-700">
            {Math.round(glowIntensity * 100)}%
          </span>
        </label>

        <label className="flex items-center gap-3">
          <span className="w-20 text-slate-600">光晕范围:</span>
          <input
            type="range"
            min={0.8}
            max={1.4}
            step={0.02}
            value={haloSpread}
            onChange={(e) => setHaloSpread(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-blue-600"
          />
          <span className="w-12 text-right font-mono tabular-nums text-slate-700">
            {Math.round(haloSpread * 100)}%
          </span>
        </label>
      </div>
    </div>
  );
}
