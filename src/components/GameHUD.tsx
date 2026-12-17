import {
  ChevronDown,
  ChevronUp,
  Compass,
  Grid,
  HelpCircle,
  RotateCcw,
  RotateCw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { VIEW_LABELS, VIEW_ORDER } from '../engine/graphSolver';
import { GameProgress, LevelDef, ViewDirection } from '../types/game';

interface GameHUDProps {
  screen: 'title' | 'playing' | 'victory';
  level: LevelDef;
  allLevels: LevelDef[];
  progress: GameProgress;
  currentView: ViewDirection;
  opticalLinksCount: number;
  stepCount: number;
  victoryStats: { steps: number; opticalCrossings: number } | null;
  dockCollapsed: boolean;
  hintOpen: boolean;
  chaptersOpen: boolean;
  crankBlockedToast: boolean;
  muted: boolean;
  onStartGame: () => void;
  onSelectLevel: (idx: number) => void;
  onChangeView: (view: ViewDirection) => void;
  onStepView: (dir: -1 | 1) => void;
  onResetLevel: () => void;
  onToggleDock: () => void;
  onToggleHint: () => void;
  onToggleChapters: () => void;
  onToggleMute: () => void;
  onNextLevel: () => void;
  onBackToTitle: () => void;
}

export function GameHUD({
  screen,
  level,
  allLevels,
  progress,
  currentView,
  opticalLinksCount,
  stepCount,
  victoryStats,
  dockCollapsed,
  hintOpen,
  chaptersOpen,
  crankBlockedToast,
  muted,
  onStartGame,
  onSelectLevel,
  onChangeView,
  onStepView,
  onResetLevel,
  onToggleDock,
  onToggleHint,
  onToggleChapters,
  onToggleMute,
  onNextLevel,
  onBackToTitle,
}: GameHUDProps) {
  const isFinalLevel = level.id === allLevels[allLevels.length - 1].id;

  if (screen === 'title') {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] md:justify-between md:p-10">
        {/* Title Card: Bottom-docked on portrait mobile so the floating 3D temple stays visible above */}
        <div className="pointer-events-auto mx-auto w-full max-w-md rounded-2xl border border-[#D8CBB8] bg-[#FAF6EE]/94 px-5 py-5 shadow-xl md:mx-0 md:px-7 md:py-6">
          <div className="flex items-center gap-3.5">
            <svg
              width="42"
              height="42"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <polygon
                points="24,4 42,14 42,34 24,44 6,34 6,14"
                stroke="#B8853A"
                strokeWidth="2"
                fill="#F4EBD9"
              />
              <polygon
                points="24,4 42,14 24,24 6,14"
                fill="#E3D2B6"
                stroke="#B8853A"
                strokeWidth="1.2"
              />
              <polygon
                points="24,24 42,14 42,34 24,44"
                fill="#D4BC96"
                stroke="#B8853A"
                strokeWidth="1.2"
              />
              <circle cx="24" cy="24" r="4.5" fill="#2C425E" stroke="#D9AD5B" strokeWidth="1.5" />
            </svg>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] text-[#8F775A]">
                SOLSTICE ARCH · 3D 视差谜境
              </p>
              <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-[#252B36]">
                错位回廊
              </h1>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-[#575148] sm:text-sm">
            转动悬浮古迹的黄铜轮盘，滑动切换正交视角，让错落的石阶在视线里合二为一。
          </p>

          <div className="mt-4 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onStartGame}
              className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-[#2C425E] px-6 py-2.5 text-sm font-semibold text-[#FAF6EE] shadow-md transition-transform duration-150 hover:bg-[#22344B] active:scale-[0.98] sm:flex-initial"
            >
              启程探索
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? '开启音效' : '静音'}
              className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#D4C6B2] bg-[#F3ECE0] text-[#4A433B] transition-colors active:bg-[#E4D7C3]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>

          {/* Chapter quick-jump (>=44px touch targets) */}
          <div className="mt-4 border-t border-[#E4D8C7] pt-3">
            <p className="mb-2 text-[11px] font-medium tracking-wider text-[#857766]">
              选择章节
            </p>
            <div className="grid grid-cols-6 gap-1.5">
              {allLevels.map((lvl, idx) => {
                const cleared = progress.bestSteps[lvl.id] !== undefined;
                const isSelected = lvl.id === level.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSelectLevel(idx)}
                    className={`min-h-[44px] cursor-pointer rounded-lg border text-center text-xs font-semibold tabular-nums transition-colors ${
                      isSelected
                        ? 'border-[#B8853A] bg-[#DFC89F] text-[#252B36]'
                        : cleared
                          ? 'border-[#C6D6CE] bg-[#E3EEE8] text-[#2D5446] active:bg-[#D5E6DD]'
                          : 'border-[#DDD0BE] bg-[#F7F1E7] text-[#5C544B] active:bg-[#EDE4D5]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-3 text-center text-[11px] text-[#7A6F62] md:hidden">
            点按石阶移动 · 点按或滑动黄铜轮盘 · 单指滑天空转视角 · 双指缩放
          </p>
        </div>

        {/* Desktop control hint */}
        <div className="pointer-events-auto mx-auto hidden rounded-xl border border-[#D8CBB8] bg-[#FAF6EE]/90 px-4 py-2 text-xs font-medium text-[#585046] shadow-sm md:block">
          点击石阶行走 · 点击/拖拽黄铜轮盘旋转 · 拖拽空白处或 A / D 切换视角 · 滚轮/双指缩放
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Top-Left Minimal Chapter & Status Bar (Mobile-Safe Width) */}
      <div className="pointer-events-auto fixed left-3 right-3 top-[max(0.75rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 rounded-xl border border-[#D8CBB8] bg-[#FAF6EE]/94 px-3 py-2 shadow-md sm:left-4 sm:right-auto sm:justify-start sm:gap-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToTitle}
            className="min-h-[36px] shrink-0 cursor-pointer rounded-lg bg-[#EDE3D3] px-2.5 py-1 text-xs font-semibold text-[#4A433B] transition-colors active:bg-[#E1D4BE]"
            title="返回主界面"
          >
            {`第 ${level.id} 章`}
          </button>

          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-[#252B36]">{level.title}</div>
            <div className="hidden truncate text-[11px] text-[#786D5E] sm:block">
              {level.subtitle}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 text-xs font-semibold tabular-nums text-[#3E3932] sm:border-l sm:border-[#DFD3C1] sm:pl-3">
          <span>{stepCount} 步</span>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${
              opticalLinksCount > 0
                ? 'bg-[#E3F1EA] text-[#26634E]'
                : 'bg-[#EFE8DB] text-[#7D7366]'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            {opticalLinksCount}
          </span>
        </div>
      </div>

      {/* Contextual Hint or Crank Warning */}
      {(hintOpen || crankBlockedToast) && (
        <div className="pointer-events-auto fixed left-1/2 top-[calc(max(0.75rem,env(safe-area-inset-top))+58px)] z-30 w-[min(500px,92vw)] -translate-x-1/2 rounded-xl border border-[#D4B888] bg-[#FFF9EE]/96 px-4 py-3 text-xs leading-relaxed text-[#3F362B] shadow-lg">
          {crankBlockedToast ? (
            <span className="font-semibold text-[#9E4A3B]">
              旅人正站在该机关桥面上，请先移动至其他石阶再旋转轮盘。
            </span>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="mr-1.5 font-bold text-[#A56E22]">指引：</span>
                {level.hint}
              </div>
              <button
                type="button"
                onClick={onToggleHint}
                className="min-h-[32px] shrink-0 cursor-pointer rounded px-2 py-1 text-[11px] font-semibold text-[#7A6B57] active:bg-[#EFE3CE]"
              >
                关闭
              </button>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Mobile-Friendly Bottom Control Dock */}
      <div
        className={`pointer-events-auto fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-20 w-[min(820px,95vw)] -translate-x-1/2 transition-transform duration-200 ${
          dockCollapsed ? 'translate-y-[calc(100%+24px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Tab */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onToggleDock}
            className={`flex min-h-[32px] cursor-pointer items-center gap-1 rounded-t-lg border border-b-0 border-[#D8CBB8] bg-[#FAF6EE]/95 px-3.5 py-1 text-[11px] font-semibold text-[#5E5449] shadow-sm transition-transform ${
              dockCollapsed ? '-translate-y-8 rounded-b-lg border-b' : ''
            }`}
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                展开控制栏
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                收起控制栏
              </>
            )}
          </button>
        </div>

        {/* Main Dock Body: clean 2-row compact stack on phones, single row on tablets/desktop */}
        <div className="flex flex-col gap-2 rounded-2xl border border-[#D8CBB8] bg-[#FAF6EE]/95 p-2.5 shadow-xl sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-2.5">
          {/* Isometric View Compass */}
          <div className="flex items-center justify-between gap-1 sm:justify-start">
            <span className="mr-1 hidden items-center gap-1 text-xs font-semibold text-[#6F6558] md:inline-flex">
              <Compass className="h-3.5 w-3.5 text-[#B58238]" />
              视角
            </span>
            <button
              type="button"
              onClick={() => onStepView(-1)}
              aria-label="向左旋转视角"
              className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#DDD0BE] bg-[#F2EADF] text-[#463F37] active:bg-[#E4D5C0]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="grid flex-1 grid-cols-4 gap-1 sm:flex sm:flex-initial">
              {VIEW_ORDER.map((v) => {
                const active = v === currentView;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onChangeView(v)}
                    className={`min-h-[44px] cursor-pointer rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#2C425E] text-[#FAF6EE] shadow-sm'
                        : 'bg-[#EFE7DA] text-[#5B5247] active:bg-[#E0D2BC]'
                    }`}
                  >
                    {VIEW_LABELS[v].short}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onStepView(1)}
              aria-label="向右旋转视角"
              className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#DDD0BE] bg-[#F2EADF] text-[#463F37] active:bg-[#E4D5C0]"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>

          {/* Utility Buttons (>=44px touch targets) */}
          <div className="grid grid-cols-4 gap-1.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={onToggleHint}
              className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                hintOpen
                  ? 'border-[#C59445] bg-[#EFE0C2] text-[#5C3E14]'
                  : 'border-[#DDD0BE] bg-[#F2EADF] text-[#4B443B] active:bg-[#E4D5C0]'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
              <span>提示</span>
            </button>

            <button
              type="button"
              onClick={onResetLevel}
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#DDD0BE] bg-[#F2EADF] px-2.5 text-xs font-semibold text-[#4B443B] transition-colors active:bg-[#E4D5C0]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>重置</span>
            </button>

            <button
              type="button"
              onClick={onToggleChapters}
              className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#DDD0BE] bg-[#F2EADF] px-2.5 text-xs font-semibold text-[#4B443B] transition-colors active:bg-[#E4D5C0]"
            >
              <Grid className="h-4 w-4" />
              <span>章节</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? '开启音效' : '静音'}
              className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[#DDD0BE] bg-[#F2EADF] text-[#4B443B] transition-colors active:bg-[#E4D5C0]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Chapters Modal */}
      {chaptersOpen && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#1B2029]/45 p-4">
          <div className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#D8CBB8] bg-[#FAF6EE] p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#252B36]">回廊章节</h2>
              <button
                type="button"
                onClick={onToggleChapters}
                className="min-h-[40px] cursor-pointer rounded-xl bg-[#EDE3D3] px-4 py-1.5 text-xs font-semibold text-[#4A433B] active:bg-[#E2D4BE]"
              >
                关闭
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {allLevels.map((lvl, idx) => {
                const best = progress.bestSteps[lvl.id];
                const isCurrent = lvl.id === level.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSelectLevel(idx)}
                    className={`flex min-h-[56px] cursor-pointer items-center justify-between rounded-xl border p-3.5 text-left transition-colors ${
                      isCurrent
                        ? 'border-[#B8853A] bg-[#EFE1C6]'
                        : 'border-[#E0D4C2] bg-[#F4EEE4] active:bg-[#ECE2D3]'
                    }`}
                  >
                    <div>
                      <div className="text-[10px] font-bold tracking-widest text-[#8B7558]">
                        {lvl.code}
                      </div>
                      <div className="text-sm font-bold text-[#252B36]">{lvl.title}</div>
                    </div>
                    <div className="text-right text-xs font-semibold tabular-nums">
                      {best !== undefined ? (
                        <span className="rounded-md bg-[#DCECE4] px-2 py-1 text-[#255A47]">
                          最佳 {best} 步
                        </span>
                      ) : (
                        <span className="text-[#928675]">未通关</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {screen === 'victory' && victoryStats && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#1A202B]/45 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#D8CBB8] bg-[#FAF6EE] p-6 text-center shadow-2xl sm:p-7">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#D5B782] bg-[#F3E6CE]">
              <Sparkles className="h-6 w-6 text-[#A87224]" />
            </div>

            <p className="mt-3.5 text-xs font-bold tracking-[0.2em] text-[#8E7657]">
              {level.code} · 通关达成
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#252B36]">
              {isFinalLevel ? '圣殿终章 · 圆满登顶' : level.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#61584D]">
              {isFinalLevel
                ? '你已解开所有立体错位之谜，抵达观星回廊的最高穹顶。'
                : '视界交汇之处，不可能的道路亦然通达。'}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E2D6C5] bg-[#F3ECE0] p-3">
                <div className="text-[11px] font-medium text-[#7C7162]">行走步数</div>
                <div className="mt-0.5 text-xl font-bold tabular-nums text-[#252B36]">
                  {victoryStats.steps}
                </div>
              </div>
              <div className="rounded-xl border border-[#E2D6C5] bg-[#F3ECE0] p-3">
                <div className="text-[11px] font-medium text-[#7C7162]">跨越视差桥</div>
                <div className="mt-0.5 text-xl font-bold tabular-nums text-[#26634E]">
                  {victoryStats.opticalCrossings} 次
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onResetLevel}
                className="min-h-[44px] cursor-pointer rounded-xl border border-[#D4C6B2] bg-[#F2EADF] px-4 py-2.5 text-sm font-semibold text-[#4A433B] active:bg-[#E6DAC8]"
              >
                重玩本关
              </button>
              <button
                type="button"
                onClick={onNextLevel}
                className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-[#2C425E] px-6 py-2.5 text-sm font-semibold text-[#FAF6EE] shadow-md transition-transform duration-150 active:scale-[0.98]"
              >
                {isFinalLevel ? '重温第一章' : '下一章'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
