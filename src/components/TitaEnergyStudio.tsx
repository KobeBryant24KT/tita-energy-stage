import { GIFEncoder, quantize } from 'gifenc';
import { Code2, Download, Film, Move, Pause, Play, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ApngEncoder } from '../lib/apngEncoder';
import { applyPaletteWithDither } from '../lib/gifDither';
import {
  renderTitaEnergyFrame,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  type StageAssets,
} from '../lib/titaEnergyRenderer';
import CanvasCodeModal, { type StageLayoutConfig } from './CanvasCodeModal';

type BackgroundMode = 'white' | 'transparent';
type MotionPreset = 'standard' | 'intense' | 'gentle';

const PRESET_CONFIG: Record<
  MotionPreset,
  { label: string; pulse: number; bounce: number; baseCycleMs: number }
> = {
  standard: { label: '标准能量驱动', pulse: 1.0, bounce: 1.0, baseCycleMs: 2800 },
  intense: { label: '强脉冲共振', pulse: 1.45, bounce: 1.32, baseCycleMs: 2400 },
  gentle: { label: '柔和巡航', pulse: 0.72, bounce: 0.68, baseCycleMs: 3400 },
};

const MASCOT_CYCLE_MS = PRESET_CONFIG.standard.baseCycleMs / 0.75;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`加载切图失败: ${src}`));
    img.src = src;
  });
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function TitaEnergyStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<StageAssets | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<0.5 | 0.75 | 1 | 1.5 | 2>(0.5);
  const [preset, setPreset] = useState<MotionPreset>('intense');
  const [background, setBackground] = useState<BackgroundMode>('transparent');
  const [showMascot, setShowMascot] = useState(true);

  const [exportStatus, setExportStatus] = useState<{
    kind: 'apng' | 'gif' | 'webm';
    progress: number;
  } | null>(null);
  const [exportWidth, setExportWidth] = useState<960 | 1280 | 1672 | 1920>(1280);
  const [codeModalOpen, setCodeModalOpen] = useState(false);

  // Interactive position, scale, and opacity controls (synced to preview, exports & code kit)
  const [sceneScale, setSceneScale] = useState(1);
  const [sceneOffsetX, setSceneOffsetX] = useState(0);
  const [sceneOffsetY, setSceneOffsetY] = useState(0);

  const [mascotScale, setMascotScale] = useState(0.268);
  const [mascotOffsetX, setMascotOffsetX] = useState(0);
  const [mascotOffsetY, setMascotOffsetY] = useState(0);
  const [mascotOpacity, setMascotOpacity] = useState(1);

  const [stageScaleOverride, setStageScaleOverride] = useState<number | null>(null);
  const [stageOffsetX, setStageOffsetX] = useState(0);
  const [stageOffsetY, setStageOffsetY] = useState(0);
  const [stageOpacity, setStageOpacity] = useState(1);

  const effectiveStageScale = stageScaleOverride ?? (showMascot ? 0.88 : 1);

  const layoutConfig = useMemo<StageLayoutConfig>(
    () => ({
      scale: Number(sceneScale.toFixed(3)),
      offsetX: Math.round(sceneOffsetX),
      offsetY: Math.round(sceneOffsetY),
      mascot: {
        offsetX: Math.round(mascotOffsetX),
        offsetY: Math.round(mascotOffsetY),
        scale: Number(mascotScale.toFixed(3)),
        opacity: Number(mascotOpacity.toFixed(2)),
      },
      stage: {
        offsetX: Math.round(stageOffsetX),
        offsetY: Math.round(stageOffsetY),
        scale: Number(effectiveStageScale.toFixed(3)),
        opacity: Number(stageOpacity.toFixed(2)),
      },
    }),
    [
      effectiveStageScale,
      mascotOffsetX,
      mascotOffsetY,
      mascotOpacity,
      mascotScale,
      sceneOffsetX,
      sceneOffsetY,
      sceneScale,
      stageOffsetX,
      stageOffsetY,
      stageOpacity,
    ],
  );

  const isLayoutModified =
    sceneScale !== 1 ||
    sceneOffsetX !== 0 ||
    sceneOffsetY !== 0 ||
    mascotScale !== 0.268 ||
    mascotOffsetX !== 0 ||
    mascotOffsetY !== 0 ||
    mascotOpacity !== 1 ||
    stageScaleOverride !== null ||
    stageOffsetX !== 0 ||
    stageOffsetY !== 0 ||
    stageOpacity !== 1;

  const handleResetLayout = () => {
    setSceneScale(1);
    setSceneOffsetX(0);
    setSceneOffsetY(0);
    setMascotScale(0.268);
    setMascotOffsetX(0);
    setMascotOffsetY(0);
    setMascotOpacity(1);
    setStageScaleOverride(null);
    setStageOffsetX(0);
    setStageOffsetY(0);
    setStageOpacity(1);
  };

  // Track seamless animation phase without resetting when speed/preset updates
  const phaseRef = useRef(0);
  const mascotPhaseRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const renderConfigRef = useRef({
    speed,
    preset,
    background,
    showMascot,
    layoutConfig,
  });
  renderConfigRef.current = {
    speed,
    preset,
    background,
    showMascot,
    layoutConfig,
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      loadImage('/animated-stage/stage-pedestals.png'),
      loadImage('/animated-stage/cube-tita.png'),
      loadImage('/animated-stage/cube-goal.png'),
      loadImage('/animated-stage/cube-perf.png'),
      loadImage('/animated-stage/cube-proj.png'),
      loadImage('/animated-stage/cube-comp.png'),
      loadImage('/animated-stage/cube-exec.png'),
      loadImage('/animated-stage/mascot-zebra.png'),
      loadImage('/animated-stage/mascot-pedestal.png'),
    ])
      .then(([pedestals, tita, goal, perf, proj, comp, exec, mascot, mascotPedestal]) => {
        if (!active) return;
        assetsRef.current = {
          pedestals,
          tita,
          mascot,
          mascotPedestal,
          cubes: { goal, perf, proj, comp, exec },
        };
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : '素材加载失败');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Honor reduced motion initially
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPlaying(false);
    }
  }, []);

  // Sync preview canvas resolution to display size & Retina DPR (up to 2x)
  useEffect(() => {
    if (loading || loadError) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const syncResolution = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(STAGE_WIDTH, Math.round((rect.width || STAGE_WIDTH) * dpr));
      const targetH = Math.round((targetW * STAGE_HEIGHT) / STAGE_WIDTH);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    syncResolution();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(syncResolution);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [loading, loadError]);

  // Redraw immediately whenever visual controls change while paused
  useEffect(() => {
    if (loading || loadError) return;
    const canvas = canvasRef.current;
    const assets = assetsRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !assets || !ctx) return;

    renderTitaEnergyFrame(ctx, assets, canvas.width, canvas.height, phaseRef.current, {
      background,
      pulseIntensity: PRESET_CONFIG[preset].pulse,
      bounceAmount: PRESET_CONFIG[preset].bounce,
      mascotProgress: mascotPhaseRef.current,
      showMascot,
      ...layoutConfig,
    });
  }, [loading, loadError, preset, background, showMascot, layoutConfig]);

  // Keep rAF loop stable so slider/preset/speed updates never tear down or restart playback
  useEffect(() => {
    if (loading || loadError || !playing || exportStatus) {
      lastTimeRef.current = null;
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      const currentCanvas = canvasRef.current;
      const currentAssets = assetsRef.current;
      if (currentCanvas && currentAssets) {
        const cfg = renderConfigRef.current;
        if (lastTimeRef.current !== null) {
          const dt = Math.min(100, now - lastTimeRef.current);
          const cycleMs = PRESET_CONFIG[cfg.preset].baseCycleMs / cfg.speed;
          phaseRef.current = (phaseRef.current + dt / cycleMs) % 1;
          mascotPhaseRef.current = (mascotPhaseRef.current + dt / MASCOT_CYCLE_MS) % 1;
        }
        lastTimeRef.current = now;

        const currentCtx = currentCanvas.getContext('2d');
        if (currentCtx) {
          renderTitaEnergyFrame(
            currentCtx,
            currentAssets,
            currentCanvas.width,
            currentCanvas.height,
            phaseRef.current,
            {
              background: cfg.background,
              pulseIntensity: PRESET_CONFIG[cfg.preset].pulse,
              bounceAmount: PRESET_CONFIG[cfg.preset].bounce,
              mascotProgress: mascotPhaseRef.current,
              showMascot: cfg.showMascot,
              ...cfg.layoutConfig,
            },
          );
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const startRaf = () => {
      if (rafId === 0 && !document.hidden) {
        lastTimeRef.current = null;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        lastTimeRef.current = null;
      } else {
        startRaf();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    startRaf();
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      lastTimeRef.current = null;
    };
  }, [loading, loadError, playing, exportStatus]);

  const handleResetPhase = () => {
    phaseRef.current = 0;
    mascotPhaseRef.current = 0;
    const canvas = canvasRef.current;
    const assets = assetsRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && assets && ctx) {
      renderTitaEnergyFrame(ctx, assets, canvas.width, canvas.height, 0, {
        background,
        pulseIntensity: PRESET_CONFIG[preset].pulse,
        bounceAmount: PRESET_CONFIG[preset].bounce,
        mascotProgress: 0,
        showMascot,
        ...layoutConfig,
      });
    }
  };

  const handleExportApng = async () => {
    const assets = assetsRef.current;
    if (!assets || exportStatus) return;

    const w = exportWidth;
    const h = Math.round((w * STAGE_HEIGHT) / STAGE_WIDTH);
    const cycleMs = PRESET_CONFIG[preset].baseCycleMs / speed;
    const totalFrames = Math.min(84, Math.max(40, Math.round(cycleMs / 55)));
    const delayMs = Math.max(30, Math.round(cycleMs / totalFrames));

    setExportStatus({ kind: 'apng', progress: 0 });
    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const ctx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const encoder = new ApngEncoder(w, h, totalFrames, 0);
      const isTransparent = background === 'transparent';

      for (let i = 0; i < totalFrames; i++) {
        const p = i / totalFrames;
        renderTitaEnergyFrame(ctx, assets, w, h, p, {
          background,
          pulseIntensity: PRESET_CONFIG[preset].pulse,
          bounceAmount: PRESET_CONFIG[preset].bounce,
          showMascot,
          ...layoutConfig,
          exportMode: 'preview',
        });

        const { data } = ctx.getImageData(0, 0, w, h);
        await encoder.addFrame(data, delayMs, isTransparent);

        setExportStatus({
          kind: 'apng',
          progress: Math.round(((i + 1) / totalFrames) * 100),
        });

        await new Promise((r) => window.setTimeout(r, 0));
      }

      const blob = encoder.finish();
      triggerDownload(blob, `tita-energy-core-${w}x${h}.png`);
    } finally {
      setExportStatus(null);
    }
  };

  const handleExportGif = async () => {
    const assets = assetsRef.current;
    if (!assets || exportStatus) return;

    const w = exportWidth;
    const h = Math.round((w * STAGE_HEIGHT) / STAGE_WIDTH);
    const cycleMs = PRESET_CONFIG[preset].baseCycleMs / speed;
    // Target ~18 FPS (50-60ms/frame) so exported GIF plays smoothly without stuttering
    const totalFrames = Math.min(84, Math.max(42, Math.round(cycleMs / 55)));
    const delayMs = Math.max(40, Math.round(cycleMs / totalFrames / 10) * 10);

    setExportStatus({ kind: 'gif', progress: 0 });
    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const ctx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      const isTransparent = background === 'transparent';

      // Build a single shared 255-color global palette (+ index 0 reserved for transparency/delta)
      const samplePhases = [0, 0.25, 0.5, 0.75];
      const sampleW = 420;
      const sampleH = Math.round((sampleW * STAGE_HEIGHT) / STAGE_WIDTH);
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = sampleW;
      sampleCanvas.height = sampleH;
      const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

      const sampleBufferAlloc = new Uint8ClampedArray(samplePhases.length * sampleW * sampleH * 4);
      let sampleWriteOffset = 0;
      if (sampleCtx) {
        for (const sp of samplePhases) {
          // Exports intentionally omit mascotProgress so zebra & stage share one seamless loop period
          renderTitaEnergyFrame(sampleCtx, assets, sampleW, sampleH, sp, {
            background,
            pulseIntensity: PRESET_CONFIG[preset].pulse,
            bounceAmount: PRESET_CONFIG[preset].bounce,
            showMascot,
            ...layoutConfig,
            exportMode: isTransparent ? 'transparent-gif' : 'preview',
          });
          const sData = sampleCtx.getImageData(0, 0, sampleW, sampleH).data;
          for (let i = 0; i < sData.length; i += 4) {
            if (isTransparent && sData[i + 3] < 110) continue;
            sampleBufferAlloc[sampleWriteOffset++] = sData[i];
            sampleBufferAlloc[sampleWriteOffset++] = sData[i + 1];
            sampleBufferAlloc[sampleWriteOffset++] = sData[i + 2];
            sampleBufferAlloc[sampleWriteOffset++] = 255;
          }
        }
      }

      const sampleBuffer =
        sampleWriteOffset > 0
          ? sampleBufferAlloc.subarray(0, sampleWriteOffset)
          : new Uint8ClampedArray([255, 255, 255, 255]);
      const fgPalette = quantize(sampleBuffer, 255, { format: 'rgb565' });
      const fullPalette = [[0, 0, 0], ...fgPalette];

      const encoder = GIFEncoder();
      let prevDisplayedIndex: Uint8Array | null = null;

      for (let i = 0; i < totalFrames; i++) {
        const p = i / totalFrames;
        renderTitaEnergyFrame(ctx, assets, w, h, p, {
          background,
          pulseIntensity: PRESET_CONFIG[preset].pulse,
          bounceAmount: PRESET_CONFIG[preset].bounce,
          showMascot,
          ...layoutConfig,
          exportMode: isTransparent ? 'transparent-gif' : 'preview',
        });

        const { data } = ctx.getImageData(0, 0, w, h);

        if (isTransparent) {
          const pixelCount = w * h;
          const transparentMask = new Uint8Array(pixelCount);

          for (let px = 0; px < pixelCount; px++) {
            const offset = px * 4;
            if (data[offset + 3] < 110) {
              transparentMask[px] = 1;
            }
          }

          const index = applyPaletteWithDither(data, w, h, fgPalette, {
            transparentMask,
            transparentIndex: 0,
            paletteOffset: 1,
            ditherStrength: 0.65,
          });

          encoder.writeFrame(index, w, h, {
            palette: i === 0 ? fullPalette : null,
            delay: delayMs,
            repeat: 0,
            transparent: true,
            transparentIndex: 0,
            dispose: 2,
          });
        } else {
          const rawIndex = applyPaletteWithDither(data, w, h, fgPalette, {
            paletteOffset: 1,
            ditherStrength: 0.72,
          });

          // LZW Frame-Delta optimization: unchanged pixels reuse previous frame via transparent index 0
          let frameToWrite = rawIndex;
          if (prevDisplayedIndex !== null) {
            const delta = new Uint8Array(rawIndex.length);
            for (let px = 0; px < rawIndex.length; px++) {
              const nextVal = rawIndex[px];
              if (nextVal === prevDisplayedIndex[px]) {
                delta[px] = 0;
              } else {
                delta[px] = nextVal;
                prevDisplayedIndex[px] = nextVal;
              }
            }
            frameToWrite = delta;
          } else {
            prevDisplayedIndex = new Uint8Array(rawIndex);
          }

          encoder.writeFrame(frameToWrite, w, h, {
            palette: i === 0 ? fullPalette : null,
            delay: delayMs,
            repeat: 0,
            transparent: true,
            transparentIndex: 0,
            dispose: 1,
          });
        }

        setExportStatus({
          kind: 'gif',
          progress: Math.round(((i + 1) / totalFrames) * 100),
        });

        await new Promise((r) => window.setTimeout(r, 0));
      }

      encoder.finish();
      const gifBytes = new Uint8Array(encoder.bytes());
      const blob = new Blob([gifBytes], { type: 'image/gif' });
      triggerDownload(blob, `tita-energy-core-${w}x${h}.gif`);
    } finally {
      setExportStatus(null);
    }
  };

  const handleExportWebm = async () => {
    const assets = assetsRef.current;
    if (!assets || exportStatus || typeof MediaRecorder === 'undefined') return;

    const w = exportWidth;
    const h = Math.round((w * STAGE_HEIGHT) / STAGE_WIDTH);
    const fps = 30;
    const cycleMs = PRESET_CONFIG[preset].baseCycleMs / speed;
    const totalFrames = Math.max(30, Math.round((cycleMs / 1000) * fps));

    setExportStatus({ kind: 'webm', progress: 0 });
    let stream: MediaStream | null = null;
    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const ctx = offscreen.getContext('2d');
      if (!ctx) return;

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      stream = offscreen.captureStream(fps);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 2_600_000,
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: mimeType }));
        };
      });

      recorder.start();
      const frameInterval = 1000 / fps;
      const startTime = performance.now();

      for (let i = 0; i < totalFrames; i++) {
        const p = i / totalFrames;
        renderTitaEnergyFrame(ctx, assets, w, h, p, {
          background,
          pulseIntensity: PRESET_CONFIG[preset].pulse,
          bounceAmount: PRESET_CONFIG[preset].bounce,
          showMascot,
          ...layoutConfig,
        });
        setExportStatus({
          kind: 'webm',
          progress: Math.round(((i + 1) / totalFrames) * 100),
        });
        const remaining = startTime + (i + 1) * frameInterval - performance.now();
        await new Promise((r) => window.setTimeout(r, Math.max(0, remaining)));
      }

      recorder.stop();
      const blob = await donePromise;
      triggerDownload(blob, `tita-energy-core-${w}x${h}.webm`);
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
      setExportStatus(null);
    }
  };

  return (
    <main className="mx-auto max-w-[1560px] space-y-6 px-5 py-6">
      {/* Main Stage Viewport */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div
          className={`relative flex aspect-[1672/941] w-full items-center justify-center ${
            background === 'transparent' ? 'checkerboard-bg' : 'bg-white'
          }`}
        >
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-sm text-slate-500">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
              <span>正在加载 3D 分层素材...</span>
            </div>
          ) : loadError ? (
            <div className="text-sm text-rose-600">{loadError}</div>
          ) : (
            <canvas
              ref={canvasRef}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              className="h-full w-full object-contain"
              aria-label="Tita AI 能量核心运转动画"
            />
          )}
        </div>

        {/* Single-row Toolbar beneath Viewport */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50/60 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
            >
              {playing ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  暂停
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  播放
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetPhase}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
              title="回到循环起点"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置起点
            </button>

            <div className="h-5 w-px bg-slate-200" />

            {/* Speed segmented control */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              {([0.5, 0.75, 1, 1.5, 2] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium tabular-nums transition-colors ${
                    speed === s
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            {/* Preset segmented control */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              {(Object.keys(PRESET_CONFIG) as MotionPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreset(key)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                    preset === key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {PRESET_CONFIG[key].label}
                </button>
              ))}
            </div>

            {/* Background mode */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setBackground('white')}
                className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                  background === 'white'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                纯白底
              </button>
              <button
                type="button"
                onClick={() => setBackground('transparent')}
                className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                  background === 'transparent'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                透明底
              </button>
            </div>

            {/* Mascot inclusion toggle */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setShowMascot(true)}
                className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                  showMascot
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                含斑马整图
              </button>
              <button
                type="button"
                onClick={() => setShowMascot(false)}
                className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                  !showMascot
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                仅核心舞台
              </button>
            </div>
          </div>

          {/* Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={exportWidth}
                onChange={(e) => setExportWidth(Number(e.target.value) as 960 | 1280 | 1672 | 1920)}
                aria-label="选择导出分辨率"
                className="cursor-pointer bg-transparent font-medium tabular-nums text-slate-800 outline-none"
              >
                <option value={1280}>1280×720 HD（推荐）</option>
                <option value={1672}>1672×941 原图超清</option>
                <option value={1920}>1920×1081 Full HD</option>
                <option value={960}>960×540 轻量</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setCodeModalOpen(true)}
              disabled={loading}
              title="获取零依赖原生 Canvas 前端代码与 9 张透明素材包，Retina 屏 60FPS 高清渲染"
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Code2 className="h-3.5 w-3.5" />
              导出 Canvas 代码
            </button>

            <button
              type="button"
              onClick={handleExportApng}
              disabled={loading || Boolean(exportStatus)}
              title="32位真彩透明无损动图（PNG 格式，浏览器/网页/macOS 原生直接播放，零色带失真）"
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {exportStatus?.kind === 'apng'
                  ? `生成 APNG ${exportStatus.progress}%`
                  : '导出无损 APNG'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportGif}
              disabled={loading || Boolean(exportStatus)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {exportStatus?.kind === 'gif'
                  ? `生成 GIF ${exportStatus.progress}%`
                  : '导出 GIF 动图'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportWebm}
              disabled={loading || Boolean(exportStatus)}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Film className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {exportStatus?.kind === 'webm'
                  ? `录制 WebM ${exportStatus.progress}%`
                  : '导出 WebM 视频'}
              </span>
            </button>
          </div>
        </div>

        {/* Position, Scale & Opacity Controls (synced to preview & exported code) */}
        <div className="border-t border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <Move className="h-3.5 w-3.5 text-blue-600" />
              <span>位置与大小布局微调</span>
              <span className="font-normal text-slate-400">
                （1672×941 基准坐标系，调整后将自动写入「导出 Canvas 代码」）
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetLayout}
              disabled={!isLayoutModified}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RotateCcw className="h-3 w-3" />
              重置默认布局
            </button>
          </div>

          <div className="grid grid-cols-1 divide-y divide-slate-100 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {/* 1. Overall Scene */}
            <div className="space-y-2.5 px-5 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">整体画面</span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  scale / offsetX / offsetY
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">整体缩放</span>
                  <input
                    type="range"
                    min={0.5}
                    max={1.5}
                    step={0.01}
                    value={sceneScale}
                    onChange={(e) => setSceneScale(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {sceneScale.toFixed(2)}×
                  </span>
                </label>

                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">水平偏移</span>
                  <input
                    type="range"
                    min={-300}
                    max={300}
                    step={2}
                    value={sceneOffsetX}
                    onChange={(e) => setSceneOffsetX(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {sceneOffsetX > 0 ? `+${sceneOffsetX}` : sceneOffsetX}px
                  </span>
                </label>

                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">垂直偏移</span>
                  <input
                    type="range"
                    min={-200}
                    max={200}
                    step={2}
                    value={sceneOffsetY}
                    onChange={(e) => setSceneOffsetY(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {sceneOffsetY > 0 ? `+${sceneOffsetY}` : sceneOffsetY}px
                  </span>
                </label>
              </div>
            </div>

            {/* 2. Zebra Mascot */}
            <div className={`space-y-2.5 px-5 py-3.5 transition-opacity ${!showMascot ? 'opacity-45' : ''}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">斑马吉祥物</span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {showMascot ? 'mascot' : '当前已隐藏'}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">大小缩放</span>
                  <input
                    type="range"
                    min={0.12}
                    max={0.45}
                    step={0.002}
                    disabled={!showMascot}
                    value={mascotScale}
                    onChange={(e) => setMascotScale(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600 disabled:cursor-not-allowed"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {mascotScale.toFixed(3)}
                  </span>
                </label>

                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">水平位置</span>
                  <input
                    type="range"
                    min={-250}
                    max={400}
                    step={2}
                    disabled={!showMascot}
                    value={mascotOffsetX}
                    onChange={(e) => setMascotOffsetX(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600 disabled:cursor-not-allowed"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {mascotOffsetX > 0 ? `+${mascotOffsetX}` : mascotOffsetX}px
                  </span>
                </label>

                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">垂直位置</span>
                  <input
                    type="range"
                    min={-250}
                    max={250}
                    step={2}
                    disabled={!showMascot}
                    value={mascotOffsetY}
                    onChange={(e) => setMascotOffsetY(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600 disabled:cursor-not-allowed"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {mascotOffsetY > 0 ? `+${mascotOffsetY}` : mascotOffsetY}px
                  </span>
                </label>

                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">不透明度</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    disabled={!showMascot}
                    value={mascotOpacity}
                    onChange={(e) => setMascotOpacity(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600 disabled:cursor-not-allowed"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {Math.round(mascotOpacity * 100)}%
                  </span>
                </label>
              </div>
            </div>

            {/* 3. Core Orbital Stage */}
            <div className="space-y-2.5 px-5 py-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">核心舞台</span>
                <span className="text-[11px] text-slate-400 tabular-nums">stage</span>
              </div>

              <div className="space-y-2 text-xs">
                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">大小缩放</span>
                  <input
                    type="range"
                    min={0.5}
                    max={1.3}
                    step={0.01}
                    value={effectiveStageScale}
                    onChange={(e) => setStageScaleOverride(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {effectiveStageScale.toFixed(2)}×
                  </span>
                </label>

                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">水平位置</span>
                  <input
                    type="range"
                    min={-350}
                    max={350}
                    step={2}
                    value={stageOffsetX}
                    onChange={(e) => setStageOffsetX(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {stageOffsetX > 0 ? `+${stageOffsetX}` : stageOffsetX}px
                  </span>
                </label>

                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">垂直位置</span>
                  <input
                    type="range"
                    min={-250}
                    max={250}
                    step={2}
                    value={stageOffsetY}
                    onChange={(e) => setStageOffsetY(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {stageOffsetY > 0 ? `+${stageOffsetY}` : stageOffsetY}px
                  </span>
                </label>

                <label className="grid grid-cols-[64px_1fr_56px] items-center gap-2.5">
                  <span className="text-slate-600">不透明度</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={stageOpacity}
                    onChange={(e) => setStageOpacity(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-blue-600"
                  />
                  <span className="text-right font-mono text-[11px] tabular-nums text-slate-700">
                    {Math.round(stageOpacity * 100)}%
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet editorial breakdown of the synchronized energy layers */}
      <section className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 md:grid-cols-3">
        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold text-slate-900">01. 核心波纹驱动</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            中央 tita 标识在蓝紫水晶底座上以柔和呼吸节奏发光，柔和的靛蓝与冰蓝波纹顺着双层水晶台面向底层玻璃台面荡开，并映射彩色玻璃倒影。
          </p>
        </div>
        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold text-slate-900">02. 透亮晶体轨道旋转</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            主晶体光环与立体箭头按透视顺时针推进，核心内侧冰蓝弧形箭头反向环绕运转，外层保留单圈极简细线与微粒巡航。
          </p>
        </div>
        <div className="space-y-1.5">
          <h2 className="text-sm font-semibold text-slate-900">03. 外围模块 Q 弹律动</h2>
          <p className="text-xs leading-relaxed text-slate-600">
            AI 目标、AI 绩效、AI 项目、AI 薪酬与 AI 执行带有弹性挤压拉伸的 Q 弹微动，按顺时针节拍依次呼吸跃起。
          </p>
        </div>
      </section>
      <CanvasCodeModal
        open={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
        speed={speed}
        background={background}
        pulseIntensity={PRESET_CONFIG[preset].pulse}
        bounceAmount={PRESET_CONFIG[preset].bounce}
        showMascot={showMascot}
        layout={layoutConfig}
      />
    </main>
  );
}
