import { Check, Code2, Copy, Download, Package, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import rendererRawJs from '../lib/titaEnergyRenderer.js?raw';
import { createZipBlob } from '../lib/zipBuilder';

type FrameworkTab = 'html' | 'react' | 'vue';

export interface StageLayoutConfig {
  scale: number;
  offsetX: number;
  offsetY: number;
  mascot: {
    offsetX: number;
    offsetY: number;
    scale: number;
    opacity: number;
  };
  stage: {
    offsetX: number;
    offsetY: number;
    scale: number;
    opacity: number;
  };
}

interface CanvasCodeModalProps {
  open: boolean;
  onClose: () => void;
  speed: number;
  background: 'white' | 'transparent';
  pulseIntensity: number;
  bounceAmount: number;
  showMascot: boolean;
  layout: StageLayoutConfig;
}

const ASSET_FILENAMES = [
  'stage-pedestals.png',
  'cube-tita.png',
  'cube-goal.png',
  'cube-perf.png',
  'cube-proj.png',
  'cube-comp.png',
  'cube-exec.png',
  'mascot-zebra.png',
  'mascot-pedestal.png',
] as const;

export default function CanvasCodeModal({
  open,
  onClose,
  speed,
  background,
  pulseIntensity,
  bounceAmount,
  showMascot,
  layout,
}: CanvasCodeModalProps) {
  const [tab, setTab] = useState<FrameworkTab>('html');
  const [copiedId, setCopiedId] = useState<'snippet' | 'core' | null>(null);
  const [bundling, setBundling] = useState(false);
  const [bundleError, setBundleError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setBundleError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const snippets = useMemo(() => {
    const opts = `{
  assetBaseUrl: '/animated-stage', // 放置 9 张 PNG 切图的静态目录
  background: '${background}',      // 透明底可直接融入浅蓝登录页背景
  speed: ${speed},
  pulseIntensity: ${pulseIntensity},
  bounceAmount: ${bounceAmount},
  showMascot: ${showMascot},
  // 位置与大小配置（1672×941 基准坐标系）：
  scale: ${layout.scale},
  offsetX: ${layout.offsetX},
  offsetY: ${layout.offsetY},
  mascot: { offsetX: ${layout.mascot.offsetX}, offsetY: ${layout.mascot.offsetY}, scale: ${layout.mascot.scale}, opacity: ${layout.mascot.opacity} },
  stage: { offsetX: ${layout.stage.offsetX}, offsetY: ${layout.stage.offsetY}, scale: ${layout.stage.scale}, opacity: ${layout.stage.opacity} },
  // style: { borderRadius: '12px' },
}`;

    return {
      html: `<!-- 1. 放入您的 .base-bg_stage-wrap 容器中 -->
<div class="base-bg_stage-wrap" style="width: 100%; max-width: 1080px; aspect-ratio: 1672 / 941;">
  <canvas id="tita-stage-canvas" style="width: 100%; height: 100%; display: block;"></canvas>
</div>

<!-- 2. 引入零依赖渲染模块 (tita-energy-renderer.js) -->
<script type="module">
  import { mountTitaEnergyCanvas } from './tita-energy-renderer.js';

  const canvas = document.getElementById('tita-stage-canvas');
  const stage = await mountTitaEnergyCanvas(canvas, ${opts.replace(/\n/g, '\n  ')});

  // 如需动态调速或卸载：
  // stage.setSpeed(0.5);
  // stage.destroy();
</script>`,
      react: `import { useEffect, useRef } from 'react';
import { mountTitaEnergyCanvas } from './tita-energy-renderer';

export function TitaEnergyStage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let controller: { destroy(): void } | undefined;
    let disposed = false;

    mountTitaEnergyCanvas(canvas, ${opts.replace(/\n/g, '\n    ')}).then((ctrl) => {
      if (disposed) ctrl.destroy();
      else controller = ctrl;
    });

    return () => {
      disposed = true;
      controller?.destroy();
    };
  }, []);

  return (
    <div className="base-bg_stage-wrap" style={{ width: '100%', aspectRatio: '1672 / 941' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}`,
      vue: `<template>
  <div class="base-bg_stage-wrap" style="width: 100%; aspect-ratio: 1672 / 941;">
    <canvas ref="canvasRef" style="width: 100%; height: 100%; display: block;" />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { mountTitaEnergyCanvas } from './tita-energy-renderer.js';

const canvasRef = ref(null);
let stageController = null;

onMounted(async () => {
  if (!canvasRef.value) return;
  stageController = await mountTitaEnergyCanvas(canvasRef.value, ${opts.replace(/\n/g, '\n  ')});
});

onBeforeUnmount(() => {
  stageController?.destroy();
});
</script>`,
    };
  }, [background, bounceAmount, layout, pulseIntensity, showMascot, speed]);

  if (!open) return null;

  const copyText = async (text: string, id: 'snippet' | 'core') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadKit = async () => {
    if (bundling) return;
    setBundling(true);
    setBundleError(null);
    try {
      const encoder = new TextEncoder();
      const assetEntries = await Promise.all(
        ASSET_FILENAMES.map(async (filename) => {
          const res = await fetch(`/animated-stage/${filename}`);
          if (!res.ok) throw new Error(`读取素材失败: ${filename}`);
          const buf = new Uint8Array(await res.arrayBuffer());
          return { name: `assets/${filename}`, data: buf };
        }),
      );

      const demoHtml = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Tita AI 能量核心 — Canvas 直出高清预览</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(160deg, #eff6ff 0%, #f8fafc 45%, #eef2ff 100%);
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      }
      .base-bg_stage-wrap {
        width: min(1160px, 94vw);
        aspect-ratio: 1672 / 941;
      }
      .base-bg_stage-wrap canvas {
        width: 100%;
        height: 100%;
        display: block;
      }
    </style>
  </head>
  <body>
    <div class="base-bg_stage-wrap">
      <canvas id="tita-stage"></canvas>
    </div>
    <script type="module">
      import { mountTitaEnergyCanvas } from './tita-energy-renderer.js';

      await mountTitaEnergyCanvas(document.getElementById('tita-stage'), {
        assetBaseUrl: './assets',
        background: '${background}',
        speed: ${speed},
        pulseIntensity: ${pulseIntensity},
        bounceAmount: ${bounceAmount},
        showMascot: ${showMascot},
        scale: ${layout.scale},
        offsetX: ${layout.offsetX},
        offsetY: ${layout.offsetY},
        mascot: { offsetX: ${layout.mascot.offsetX}, offsetY: ${layout.mascot.offsetY}, scale: ${layout.mascot.scale}, opacity: ${layout.mascot.opacity} },
        stage: { offsetX: ${layout.stage.offsetX}, offsetY: ${layout.stage.offsetY}, scale: ${layout.stage.scale}, opacity: ${layout.stage.opacity} },
      });
    </script>
  </body>
</html>
`;

      const readme = `Tita AI 能量核心 — 原生 Canvas 前端集成包
========================================

优势：
1. 60 FPS 流畅动画，Retina 2x 屏幕自动超清渲染，彻底告别 GIF 锯齿与失真。
2. 原生 8-bit Alpha 透明通道，直接贴合浅蓝/渐变登录页背景，零白边毛刺。
3. 零第三方依赖，内置斑马吉祥物与能量核心舞台 9 张透明切图。

目录结构：
- tita-energy-renderer.js   核心渲染器（ES Module，含 mountTitaEnergyCanvas 一键挂载函数）
- assets/*.png              9 张分层透明切图（含分离后的斑马主体与双层水晶底座）
- demo.html                 独立演示页（需通过本地静态服务或 Vite dev server 打开，如 npx serve .）

快速接入：
1. 将 assets/ 中的 9 张 PNG 放到项目的 public/animated-stage/ 目录。
2. 将 tita-energy-renderer.js 引入项目并调用：
   const controller = await mountTitaEnergyCanvas(canvasElement, {
     assetBaseUrl: '/animated-stage',
     background: '${background}',
     speed: ${speed},
     pulseIntensity: ${pulseIntensity},
     bounceAmount: ${bounceAmount},
     showMascot: ${showMascot},
     scale: ${layout.scale},
     offsetX: ${layout.offsetX},
     offsetY: ${layout.offsetY},
     mascot: { offsetX: ${layout.mascot.offsetX}, offsetY: ${layout.mascot.offsetY}, scale: ${layout.mascot.scale}, opacity: ${layout.mascot.opacity} },
     stage: { offsetX: ${layout.stage.offsetX}, offsetY: ${layout.stage.offsetY}, scale: ${layout.stage.scale}, opacity: ${layout.stage.opacity} },
     // style: { maxWidth: '100%' },
   });

3. 运行时动态调整配置：
   controller.setOptions({
     mascot: { offsetX: 24, scale: 0.29 },
     stage: { offsetX: -16, scale: 0.92 },
   });
`;

      const zipBlob = createZipBlob([
        { name: 'tita-energy-renderer.js', data: encoder.encode(rendererRawJs) },
        { name: 'demo.html', data: encoder.encode(demoHtml) },
        { name: 'README.txt', data: encoder.encode(readme) },
        ...assetEntries,
      ]);

      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tita-energy-canvas-kit.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      setBundleError(err instanceof Error ? err.message : '打包失败，请稍后重试');
    } finally {
      setBundling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="canvas-kit-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-blue-600" />
              <h2 id="canvas-kit-title" className="text-base font-semibold text-slate-900">
                前端 Canvas 代码直接接入（Retina 超清 60 FPS）
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              相比 GIF/视频，Canvas 实时绘制在 Mac Retina 屏可按 2x 物理像素锐利渲染，原生透明零白边，整套素材约 2.1 MB。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto px-6 py-5">
          {/* Primary Action Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <Package className="h-3.5 w-3.5 text-blue-600" />
                <span>一键下载完整代码与切图包（tita-energy-canvas-kit.zip）</span>
              </div>
              <p className="text-[11px] text-slate-600">
                内置 tita-energy-renderer.js 渲染器、9 张透明 PNG 切图（含斑马与底座）及可直接运行的 demo.html。
              </p>
              {bundleError && (
                <p className="text-[11px] font-medium text-rose-600">{bundleError}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(rendererRawJs, 'core')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                {copiedId === 'core' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    已复制核心 JS
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    复制核心渲染 JS
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadKit}
                disabled={bundling}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {bundling ? '正在打包...' : '下载 ZIP 代码包'}
              </button>
            </div>
          </div>

          {/* Framework Tabs + Copy */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
                {(
                  [
                    { id: 'html', label: '原生 HTML / JS' },
                    { id: 'react', label: 'React' },
                    { id: 'vue', label: 'Vue 3' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`cursor-pointer rounded-md px-3 py-1 font-medium transition-colors ${
                      tab === item.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => copyText(snippets[tab], 'snippet')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                {copiedId === 'snippet' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    已复制示例
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    复制接入代码
                  </>
                )}
              </button>
            </div>

            <pre className="max-h-72 overflow-auto rounded-xl bg-slate-950 p-4 text-[12px] leading-relaxed text-slate-100">
              <code>{snippets[tab]}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
