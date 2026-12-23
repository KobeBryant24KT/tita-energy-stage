export interface StageAssets {
  pedestals: HTMLImageElement;
  tita: HTMLImageElement;
  mascot?: HTMLImageElement;
  mascotPedestal?: HTMLImageElement;
  cubes: {
    goal: HTMLImageElement;
    perf: HTMLImageElement;
    proj: HTMLImageElement;
    comp: HTMLImageElement;
    exec: HTMLImageElement;
  };
}

export interface ElementLayoutOptions {
  /** Explicit top-left X coordinate in the 1672x941 stage space */
  x?: number;
  /** Explicit top-left Y coordinate in the 1672x941 stage space */
  y?: number;
  /** Relative horizontal offset (px in 1672x941 stage space) */
  offsetX?: number;
  /** Relative vertical offset (px in 1672x941 stage space) */
  offsetY?: number;
  /** Scale multiplier (mascot default 0.268; stage default 0.88 with mascot, 1 standalone) */
  scale?: number;
  /** Opacity between 0 and 1 (default 1) */
  opacity?: number;
  /** Optional independent animation progress override */
  progress?: number;
  /** Optional independent bounce amount override */
  bounceAmount?: number;
  /** Optional independent pulse intensity override */
  pulseIntensity?: number;
}

export interface RenderOptions {
  background: 'white' | 'transparent';
  ringSpeed?: number;
  pulseIntensity?: number;
  bounceAmount?: number;
  mascotProgress?: number;
  mascotBounceAmount?: number;
  mascotPulseIntensity?: number;
  showMascot?: boolean;
  scale?: number;
  offsetX?: number;
  offsetY?: number;
  mascot?: ElementLayoutOptions;
  stage?: ElementLayoutOptions;
  exportMode?: 'preview' | 'transparent-gif';
}

export interface MountOptions {
  assetBaseUrl?: string;
  background?: 'white' | 'transparent';
  speed?: number;
  baseCycleMs?: number;
  pulseIntensity?: number;
  bounceAmount?: number;
  showMascot?: boolean;
  autoPlay?: boolean;
  respectReducedMotion?: boolean;
  /** Global scene zoom factor (default 1) */
  scale?: number;
  /** Global scene horizontal offset (default 0) */
  offsetX?: number;
  /** Global scene vertical offset (default 0) */
  offsetY?: number;
  /** Position, scale, and opacity adjustments for the zebra mascot */
  mascot?: ElementLayoutOptions;
  /** Position, scale, and opacity adjustments for the central energy stage */
  stage?: ElementLayoutOptions;
  /** Max devicePixelRatio cap for Retina rendering (default 2) */
  maxDpr?: number;
  /** Optional CSS styles applied to the <canvas> element */
  style?: Partial<CSSStyleDeclaration>;
}

export interface MountedStageController {
  play(): void;
  pause(): void;
  setSpeed(nextSpeed: number): void;
  setOptions(nextOptions: Partial<MountOptions>): void;
  destroy(): void;
}

export const STAGE_WIDTH: number;
export const STAGE_HEIGHT: number;

export function renderTitaEnergyFrame(
  ctx: CanvasRenderingContext2D,
  assets: StageAssets,
  width: number,
  height: number,
  progress: number,
  options?: RenderOptions,
): void;

export function mountTitaEnergyCanvas(
  canvas: HTMLCanvasElement,
  options?: MountOptions,
): Promise<MountedStageController>;
