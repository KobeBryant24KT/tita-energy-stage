import { Check, Copy, Download, Eye, EyeOff, Layers, Layout, Sparkles } from 'lucide-react';
import { useState } from 'react';
import GroundHaloDemo from './components/GroundHaloDemo';
import TitaEnergyStudio from './components/TitaEnergyStudio';

interface SliceAsset {
  file: string;
  name: string;
  category: '品牌与文案' | '3D 主视觉' | '独立 3D 模块图标' | '底部卖点徽章' | '背景底图';
  size: string;
  desc: string;
  wide?: boolean;
}

const SLICE_ASSETS: SliceAsset[] = [
  {
    file: 'logo-tita.png',
    name: '品牌 Logo (tita.com)',
    category: '品牌与文案',
    size: '178 × 45',
    desc: '左上角透明底品牌标识',
  },
  {
    file: 'slogan-badge.png',
    name: '右上角手写标语',
    category: '品牌与文案',
    size: '194 × 96',
    desc: '“让优秀的组织 更有战斗力！”透明底切图',
  },
  {
    file: 'hero-headline.png',
    name: '主视觉标题组合',
    category: '品牌与文案',
    size: '795 × 156',
    desc: '主副标题文字切图（建议优先用 HTML 排版，此图作备用）',
    wide: true,
  },
  {
    file: 'hero-illustration-full.png',
    name: '完整 3D 主视觉插画',
    category: '3D 主视觉',
    size: '875 × 441',
    desc: '吉祥物斑马 + 中央圆环舞台组合透明底大图',
    wide: true,
  },
  {
    file: 'mascot-zebra-pedestal.png',
    name: '高清 3D 斑马吉祥物 + 双层水晶底座（透明底）',
    category: '3D 主视觉',
    size: '1568 × 1632',
    desc: '去水印高清透明 PNG，保留完整毛发边缘与双层蓝晶底座',
  },
  {
    file: 'mascot-zebra.png',
    name: '3D 斑马吉祥物 + 底座（旧版小图）',
    category: '3D 主视觉',
    size: '206 × 309',
    desc: '可单独用于浮动/入场动效的透明底人物切图',
  },
  {
    file: 'orbital-stage.png',
    name: '3D 生态圆环舞台',
    category: '3D 主视觉',
    size: '651 × 441',
    desc: '不含吉祥物的中央环形轨道与六大模块底座',
    wide: true,
  },
  {
    file: 'cube-ai-goal.png',
    name: 'AI 目标图标块',
    category: '独立 3D 模块图标',
    size: '121 × 112',
    desc: '紫色圆角 3D 图标块',
  },
  {
    file: 'cube-ai-execution.png',
    name: 'AI 执行图标块',
    category: '独立 3D 模块图标',
    size: '120 × 118',
    desc: '天蓝圆角 3D 图标块',
  },
  {
    file: 'cube-ai-performance.png',
    name: 'AI 绩效图标块',
    category: '独立 3D 模块图标',
    size: '117 × 116',
    desc: '翠绿圆角 3D 图标块',
  },
  {
    file: 'cube-tita-center.png',
    name: 'tita 核心图标块',
    category: '独立 3D 模块图标',
    size: '137 × 93',
    desc: '中央深蓝发光 tita 方块',
  },
  {
    file: 'cube-ai-compensation.png',
    name: 'AI 薪酬图标块',
    category: '独立 3D 模块图标',
    size: '122 × 120',
    desc: '琥珀金圆角 3D 图标块',
  },
  {
    file: 'cube-ai-incentive.png',
    name: 'AI 激励图标块',
    category: '独立 3D 模块图标',
    size: '120 × 119',
    desc: '玫红圆角 3D 图标块',
  },
  {
    file: 'icon-connect.png',
    name: '连接业务圆标',
    category: '底部卖点徽章',
    size: '54 × 54',
    desc: '底部第 1 个纯圆形图标（配 HTML 文字）',
  },
  {
    file: 'icon-people.png',
    name: '提升人数圆标',
    category: '底部卖点徽章',
    size: '54 × 54',
    desc: '底部第 2 个纯圆形图标（配 HTML 文字）',
  },
  {
    file: 'icon-growth.png',
    name: '驱动增长圆标',
    category: '底部卖点徽章',
    size: '54 × 54',
    desc: '底部第 3 个纯圆形图标（配 HTML 文字）',
  },
  {
    file: 'feature-connect.png',
    name: '连接业务完整徽章',
    category: '底部卖点徽章',
    size: '157 × 56',
    desc: '图标 + 文案整体切图',
  },
  {
    file: 'feature-people.png',
    name: '提升人数完整徽章',
    category: '底部卖点徽章',
    size: '151 × 56',
    desc: '图标 + 文案整体切图',
  },
  {
    file: 'feature-growth.png',
    name: '驱动增长完整徽章',
    category: '底部卖点徽章',
    size: '143 × 56',
    desc: '图标 + 文案整体切图',
  },
  {
    file: 'bg-pure.png',
    name: '纯背景底图（光影色块 + 箭头）',
    category: '背景底图',
    size: '1677 × 938',
    desc: '已移除所有前景文案、人物、舞台与登录卡片的纯背景图片',
    wide: true,
  },
];

const CATEGORIES: Array<SliceAsset['category']> = [
  '品牌与文案',
  '3D 主视觉',
  '独立 3D 模块图标',
  '底部卖点徽章',
  '背景底图',
];

export default function App() {
  const [tab, setTab] = useState<'motion' | 'gallery' | 'preview'>('motion');
  const [bgStyle, setBgStyle] = useState<'checker' | 'light' | 'dark'>('checker');
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  // Interactive preview login form state
  const [loginMode, setLoginMode] = useState<'account' | 'phone'>('account');
  const [showPwd, setShowPwd] = useState(false);

  const handleCopy = async (file: string) => {
    const snippet = `<img src="/slices/${file}" alt="${file.replace('.png', '')}" />`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedFile(file);
      window.setTimeout(() => setCopiedFile((prev) => (prev === file ? null : prev)), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const previewBgClass =
    bgStyle === 'checker'
      ? 'checkerboard-bg'
      : bgStyle === 'light'
        ? 'bg-[#EAF3FF]'
        : 'bg-[#162032]';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Clean Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1560px] items-center justify-between gap-8 px-5 py-3.5">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setTab('motion');
            }}
            className="whitespace-nowrap shrink-0 text-base font-bold tracking-tight text-slate-900"
          >
            Tita AI Motion Studio
          </a>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setTab('motion')}
              className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                tab === 'motion'
                  ? 'border-blue-600 font-semibold text-blue-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              能量核心动图
            </button>
            <button
              type="button"
              onClick={() => setTab('gallery')}
              className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                tab === 'gallery'
                  ? 'border-blue-600 font-semibold text-blue-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              切图素材库
            </button>
            <button
              type="button"
              onClick={() => setTab('preview')}
              className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                tab === 'preview'
                  ? 'border-blue-600 font-semibold text-blue-600'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              <Layout className="h-3.5 w-3.5" />
              页面组装预览
            </button>
          </nav>

          <div className="shrink-0">
            {tab === 'gallery' ? (
              <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setBgStyle('checker')}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                    bgStyle === 'checker' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  棋盘格
                </button>
                <button
                  type="button"
                  onClick={() => setBgStyle('light')}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                    bgStyle === 'light' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  浅蓝底
                </button>
                <button
                  type="button"
                  onClick={() => setBgStyle('dark')}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition-colors ${
                    bgStyle === 'dark' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  深色底
                </button>
              </div>
            ) : (
              <span className="whitespace-nowrap text-xs text-slate-500 tabular-nums">
                1672 × 941 · 60fps 无缝循环
              </span>
            )}
          </div>
        </div>
      </header>

      {tab === 'motion' ? (
        <TitaEnergyStudio />
      ) : tab === 'gallery' ? (
        <main className="mx-auto max-w-7xl space-y-10 px-5 py-8">
          <GroundHaloDemo />

          {CATEGORIES.map((category) => {
            const items = SLICE_ASSETS.filter((a) => a.category === category);
            return (
              <section key={category}>
                <div className="mb-4 flex items-baseline justify-between">
                  <h2 className="text-base font-bold text-slate-900">{category}</h2>
                  <span className="text-xs text-slate-500">{items.length} 个文件</span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <div
                      key={item.file}
                      className={`flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs ${
                        item.wide ? 'sm:col-span-2 lg:col-span-2' : ''
                      }`}
                    >
                      <div
                        className={`flex min-h-[170px] flex-1 items-center justify-center p-5 ${previewBgClass}`}
                      >
                        <img
                          src={`/slices/${item.file}`}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="max-h-56 w-auto object-contain"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold text-slate-900">
                              {item.name}
                            </span>
                            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">
                              {item.size}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500">{item.desc}</p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(item.file)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            title="复制 <img> 代码"
                          >
                            {copiedFile === item.file ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                已复制
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                代码
                              </>
                            )}
                          </button>

                          <a
                            href={`/slices/${item.file}`}
                            download={item.file}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                          >
                            <Download className="h-3.5 w-3.5" />
                            下载
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </main>
      ) : (
        /* Live Frontend Assembly Preview using the sliced PNGs */
        <main className="relative flex min-h-[calc(100vh-61px)] w-full items-center justify-center overflow-hidden bg-[#EAF3FF] px-6 py-10">
          <img
            src="/slices/bg-pure.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />

          {/* Top-right Slogan Slice */}
          <img
            src="/slices/slogan-badge.png"
            alt="让优秀的组织更有战斗力"
            className="pointer-events-none absolute right-8 top-6 z-10 hidden w-44 lg:block"
          />

          <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Showcase assembled from slices */}
            <div className="space-y-6 lg:col-span-7">
              <img src="/slices/logo-tita.png" alt="tita.com" className="h-9 w-auto" />

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-600">
                  战略执行与组织人数一体化平台
                </p>
                <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                  <span className="italic text-blue-600">Tita AI</span> 目标与新绩效薪酬一体化
                </h2>
                <p className="text-sm text-slate-600 sm:text-base">
                  AI 定目标、抓执行、算结果、发激励，打造企业战略落地全链路
                </p>
              </div>

              <div className="relative flex items-end gap-2 pt-2">
                <img
                  src="/slices/mascot-zebra.png"
                  alt="Tita 吉祥物"
                  className="w-28 shrink-0 sm:w-36"
                />
                <img
                  src="/slices/orbital-stage.png"
                  alt="Tita AI 核心生态舞台"
                  className="min-w-0 flex-1 object-contain"
                />
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-slate-200/70 pt-5">
                <div className="flex items-center gap-2.5">
                  <img src="/slices/icon-connect.png" alt="连接业务" className="h-10 w-10 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">连接业务</div>
                    <div className="text-[11px] text-slate-500">打通战略到执行</div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <img src="/slices/icon-people.png" alt="提升人数" className="h-10 w-10 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">提升人数</div>
                    <div className="text-[11px] text-slate-500">激发团队潜能</div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <img src="/slices/icon-growth.png" alt="驱动增长" className="h-10 w-10 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">驱动增长</div>
                    <div className="text-[11px] text-slate-500">实现企业目标</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Login Card (clean HTML form) */}
            <div className="lg:col-span-5">
              <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-8 shadow-xl shadow-blue-900/5">
                <div className="flex justify-center gap-10 border-b border-slate-100 pb-3 text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => setLoginMode('account')}
                    className={`cursor-pointer pb-2 transition-colors ${
                      loginMode === 'account'
                        ? 'border-b-2 border-blue-600 text-blue-600'
                        : 'text-slate-400'
                    }`}
                  >
                    账号密码登录
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginMode('phone')}
                    className={`cursor-pointer pb-2 transition-colors ${
                      loginMode === 'phone'
                        ? 'border-b-2 border-blue-600 text-blue-600'
                        : 'text-slate-400'
                    }`}
                  >
                    手机号登录
                  </button>
                </div>

                <form
                  onSubmit={(e) => e.preventDefault()}
                  className="mt-6 space-y-4"
                >
                  <input
                    type="text"
                    placeholder={loginMode === 'account' ? '邮箱/手机号' : '请输入手机号'}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:bg-white"
                  />

                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      placeholder={loginMode === 'account' ? '输入你的密码' : '输入短信验证码'}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-blue-500 focus:bg-white"
                    />
                    {loginMode === 'account' && (
                      <button
                        type="button"
                        onClick={() => setShowPwd((v) => !v)}
                        aria-label={showPwd ? '隐藏密码' : '显示密码'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                      >
                        {showPwd ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" className="rounded border-slate-300" />
                      我已阅读并同意《隐私政策》和《用户服务协议》
                    </label>
                    <a href="#forgot" onClick={(e) => e.preventDefault()} className="text-blue-600">
                      忘记密码?
                    </a>
                  </div>

                  <button
                    type="submit"
                    className="w-full cursor-pointer rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                  >
                    登录
                  </button>
                </form>

                <div className="mt-6 rounded-xl bg-blue-50/70 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-700">
                      还没有账号？<span className="text-blue-600">立即注册</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      注册后即可体验 Tita 绩效管理系统
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cursor-pointer rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    注册账号 →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
