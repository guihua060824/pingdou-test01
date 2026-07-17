import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { useEffect, useState, useRef, useCallback } from 'react';
import { BrandTabs } from './components/BrandTabs';
import { ImageUploader } from './components/ImageUploader';
import { ParameterPanel } from './components/ParameterPanel';
import { PatternPreview } from './components/PatternPreview';
import { ColorStats } from './components/ColorStats';
import { ExportDialog } from './components/ExportDialog';
import { usePatternStore } from './stores/patternStore';
import { usePatternGenerator } from './hooks/usePatternGenerator';
import { exportPng, exportPdf, exportCsv } from './utils/export';
import type { ExportOptions } from './utils/export-types';
import { getColorCategory } from './utils/color-science';
import { BRANDS } from './data/brands';
import { getBrandColors } from './data/index';

function BeadIcon() {
  return (
    <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24" fill="none">
      <circle cx="7" cy="7" r="3" fill="#6366f1" />
      <circle cx="17" cy="7" r="3" fill="#818cf8" />
      <circle cx="7" cy="17" r="3" fill="#818cf8" />
      <circle cx="17" cy="17" r="3" fill="#6366f1" />
      <circle cx="12" cy="12" r="3" fill="#4f46e5" />
    </svg>
  );
}

function ShortcutHint({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl p-6 w-80 mx-3" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-sm font-bold text-gray-800 mb-3">键盘快捷键</h3>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between"><span className="text-gray-500">生成图纸</span><kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-600 font-mono">Ctrl + Enter</kbd></div>
          <div className="flex justify-between"><span className="text-gray-500">关闭弹窗</span><kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-600 font-mono">Esc</kbd></div>
          <div className="flex justify-between"><span className="text-gray-500">快捷键帮助</span><kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-gray-600 font-mono">Ctrl + /</kbd></div>
        </div>
        <button onClick={onClose} className="mt-4 w-full py-1.5 text-xs text-gray-500 bg-gray-100 rounded-lg hover:bg-gray-200">知道了</button>
      </div>
    </div>
  );
}

function HomePage() {
  const { generatePattern } = usePatternGenerator();
  const uploadedImage = usePatternStore((s) => s.uploadedImage);
  const pixelColors = usePatternStore((s) => s.pixelColors);
  const usedColors = usePatternStore((s) => s.usedColors);
  const isGenerating = usePatternStore((s) => s.isGenerating);
  const params = usePatternStore((s) => s.params);
  const selectedBrand = usePatternStore((s) => s.selectedBrand);
  const [toast, setToast] = useState<string | null>(null);
  const [autoPreview, setAutoPreview] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [exportFormat, setExportFormat] = useState<'png' | 'pdf' | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** 移动端面板控制 */
  const [mobilePanel, setMobilePanel] = useState<'params' | 'colors' | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    if (!autoPreview || !uploadedImage || isGenerating) return;
    const timer = setTimeout(() => generatePattern(), 500);
    return () => clearTimeout(timer);
  }, [autoPreview, uploadedImage, params, selectedBrand, generatePattern, isGenerating]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setShowShortcuts(false); setMobilePanel(null); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!uploadedImage) { showToast('请先上传图片'); return; }
        generatePattern();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        setShowShortcuts(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [uploadedImage, generatePattern, showToast]);

  useEffect(() => {
    const handler = () => {
      if (!uploadedImage) { showToast('请先上传图片'); return; }
      generatePattern();
    };
    window.addEventListener('generate-pattern', handler);
    return () => window.removeEventListener('generate-pattern', handler);
  }, [generatePattern, uploadedImage, showToast]);

  const handleExportConfirm = useCallback((opts: ExportOptions) => {
    if (!pixelColors) return;
    if (opts.format === 'png') {
      exportPng(pixelColors, params, usedColors || [], opts);
      showToast('PNG 已导出');
    } else {
      const brandInfo = BRANDS.find((b) => b.id === selectedBrand);
      exportPdf(pixelColors, params, usedColors || [], brandInfo?.name || selectedBrand, opts);
      showToast('PDF 已导出');
    }
    setExportFormat(null);
  }, [pixelColors, params, usedColors, selectedBrand, showToast]);

  const brandInfo = BRANDS.find((b) => b.id === selectedBrand);
  const hasResult = !!pixelColors;

  return (
    <div className="h-full flex flex-col bg-[#f8f6f3]">
      {/* 顶部导航栏 */}
      <header className="bg-white border-b border-[#e8e3dc] px-2 sm:px-5 py-2 sm:py-3 flex items-center gap-1.5 sm:gap-3 select-none shrink-0">
        <BeadIcon />
        <h1 className="text-[13px] sm:text-[15px] font-bold text-gray-800 tracking-tight truncate">拼豆图纸生成器</h1>
        <div className="h-4 w-px bg-gray-200 hidden sm:block" />
        <span className="text-[11px] text-gray-400 hidden sm:inline truncate">Image to Fuse Beads Pattern</span>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-3 shrink-0">
          <label className="hidden sm:flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={autoPreview}
              onChange={(e) => setAutoPreview(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
            <span className="text-[11px] text-gray-500">实时预览</span>
          </label>
          {/* 移动端面板切换按钮 */}
          <div className="flex sm:hidden items-center gap-1">
            <button onClick={() => setMobilePanel(mobilePanel === 'params' ? null : 'params')}
              className={`px-2.5 py-1.5 text-[11px] rounded-lg font-medium transition-colors ${
                mobilePanel === 'params' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >参数</button>
            <button onClick={() => setMobilePanel(mobilePanel === 'colors' ? null : 'colors')}
              className={`px-2.5 py-1.5 text-[11px] rounded-lg font-medium transition-colors ${
                mobilePanel === 'colors' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >统计</button>
          </div>
          <button onClick={() => setShowShortcuts(true)} className="text-[11px] text-gray-400 hover:text-gray-600 p-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
          <Link to="/colors" className="text-[11px] text-indigo-600 hover:text-indigo-800 underline whitespace-nowrap">色卡浏览</Link>
        </div>
      </header>

      <BrandTabs />

      {/* Toast 通知 */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-gray-800 text-white text-xs rounded-lg shadow-lg">{toast}</div>
      )}
      {showShortcuts && <ShortcutHint onClose={() => setShowShortcuts(false)} />}

      {/* 导出弹窗 */}
      {exportFormat && (
        <ExportDialog
          defaultFormat={exportFormat}
          onConfirm={handleExportConfirm}
          onCancel={() => setExportFormat(null)}
        />
      )}

      {/* 移动端：参数面板覆盖层 */}
      {mobilePanel === 'params' && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMobilePanel(null)}>
          <div className="absolute inset-0 bg-black/20" />
          <div className="absolute left-0 top-0 bottom-0 w-[85vw] max-w-sm bg-[#f8f6f3] shadow-xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#f8f6f3] z-10 flex items-center justify-between px-4 py-3 border-b border-[#e8e3dc]">
              <h2 className="text-sm font-semibold text-gray-700">参数设置</h2>
              <button onClick={() => setMobilePanel(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 space-y-4">
              <div className="bg-white rounded-xl border border-[#e8e3dc] shadow-sm overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#f0ece6]">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">图片</h3>
                </div>
                <div className="p-3"><ImageUploader /></div>
              </div>
              <div className="bg-white rounded-xl border border-[#e8e3dc] shadow-sm overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#f0ece6]">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">参数</h3>
                </div>
                <div className="p-3"><ParameterPanel /></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 移动端：颜色统计覆盖层 */}
      {mobilePanel === 'colors' && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMobilePanel(null)}>
          <div className="absolute inset-0 bg-black/20" />
          <div className="absolute right-0 top-0 bottom-0 w-[85vw] max-w-sm bg-[#f8f6f3] shadow-xl overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-[#f8f6f3] z-10 flex items-center justify-between px-4 py-3 border-b border-[#e8e3dc]">
              <h2 className="text-sm font-semibold text-gray-700">颜色统计</h2>
              <button onClick={() => setMobilePanel(null)} className="text-gray-400 hover:text-gray-600 p-1">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 h-[calc(100%-60px)]">
              <ColorStats />
            </div>
          </div>
        </div>
      )}

      {/* 主内容区 */}
      <div className="flex-1 flex gap-3 p-3 overflow-hidden min-h-0">
        {/* 桌面端：左侧面板 */}
        <div className="hidden md:block w-64 flex-shrink-0 space-y-3 overflow-y-auto">
          <div className="bg-white rounded-xl border border-[#e8e3dc] shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#f0ece6]">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">图片</h2>
            </div>
            <div className="p-3"><ImageUploader /></div>
          </div>
          <div className="bg-white rounded-xl border border-[#e8e3dc] shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#f0ece6]">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">参数</h2>
            </div>
            <div className="p-3"><ParameterPanel /></div>
          </div>
        </div>

        {/* 预览区域 */}
        <div className="flex-1 bg-white rounded-xl border border-[#e8e3dc] shadow-sm overflow-hidden flex flex-col min-w-0">
          <div className="px-4 py-2.5 border-b border-[#f0ece6] flex items-center gap-2">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">图纸预览</h2>
            {pixelColors && (
              <span className="text-[10px] text-gray-400 ml-auto">{params.width}×{params.height} · {params.width * params.height}颗</span>
            )}
          </div>
          <div className="flex-1 p-2 sm:p-3 min-h-0"><PatternPreview /></div>
        </div>

        {/* 桌面端：右侧面板 */}
        <div className="hidden md:flex w-56 flex-shrink-0 bg-white rounded-xl border border-[#e8e3dc] shadow-sm overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-[#f0ece6]">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">颜色统计</h2>
          </div>
          <div className="flex-1 p-3 min-h-0"><ColorStats /></div>
        </div>
      </div>

      {/* 底部操作栏 */}
      <footer className="bg-white border-t border-[#e8e3dc] px-3 sm:px-4 py-2 flex items-center gap-1.5 sm:gap-2 shrink-0">
        <span className="text-[11px] text-gray-400 mr-auto truncate max-sm:text-[10px]">
          {brandInfo?.name || selectedBrand} · {brandInfo?.colorCount || 0}色
        </span>
        <button disabled={!hasResult || isGenerating}
          onClick={() => setExportFormat('png')}
          className="px-2.5 sm:px-3 py-1.5 text-[11px] border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >PNG</button>
        <button disabled={!hasResult || isGenerating}
          onClick={() => setExportFormat('pdf')}
          className="px-2.5 sm:px-3 py-1.5 text-[11px] border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >PDF</button>
        <button disabled={!hasResult || isGenerating}
          onClick={() => { if (!pixelColors) return; exportCsv(pixelColors); showToast('CSV 已导出'); }}
          className="px-2.5 sm:px-3 py-1.5 text-[11px] border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >CSV</button>
      </footer>
    </div>
  );
}

function ColorDetail({ color, onClose }: { color: any; onClose: () => void }) {
  const hex = color.hex.replace('#', '');
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const isLight = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.5;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-72 overflow-hidden mx-3" onClick={(e) => e.stopPropagation()}>
        <div className="h-40 flex items-center justify-center" style={{ backgroundColor: color.hex }}>
          <span className={`text-lg font-bold font-mono ${isLight ? 'text-gray-800' : 'text-white'}`}>{color.code}</span>
        </div>
        <div className="p-4 space-y-2">
          <p className="text-xs text-gray-400">{color.hex}</p>
          <div className="grid grid-cols-3 gap-2 text-center mt-3">
            <div className="bg-gray-50 rounded p-1.5">
              <p className="text-[10px] text-gray-400 uppercase">HEX</p>
              <p className="text-xs font-mono font-bold text-gray-700">{color.hex}</p>
            </div>
            <div className="bg-gray-50 rounded p-1.5">
              <p className="text-[10px] text-gray-400 uppercase">R</p>
              <p className="text-xs font-mono font-bold text-gray-700">{r}</p>
            </div>
            <div className="bg-gray-50 rounded p-1.5">
              <p className="text-[10px] text-gray-400 uppercase">G</p>
              <p className="text-xs font-mono font-bold text-gray-700">{g}</p>
            </div>
            <div className="bg-gray-50 rounded p-1.5">
              <p className="text-[10px] text-gray-400 uppercase">B</p>
              <p className="text-xs font-mono font-bold text-gray-700">{b}</p>
            </div>
            <div className="bg-gray-50 rounded p-1.5 col-span-2">
              <p className="text-[10px] text-gray-400 uppercase">RGB</p>
              <p className="text-xs font-mono text-gray-600">{r}, {g}, {b}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-full py-1.5 text-xs text-gray-500 bg-gray-100 rounded-lg hover:bg-gray-200 mt-1">关闭</button>
        </div>
      </div>
    </div>
  );
}

function ColorChartPage() {
  const selectedBrand = usePatternStore((s) => s.selectedBrand);
  const setSelectedBrand = usePatternStore((s) => s.setSelectedBrand);
  const brandColors = getBrandColors(selectedBrand);
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [detailColor, setDetailColor] = useState<any>(null);

  const categories = ['', '红/粉', '橙/黄', '绿', '蓝/紫', '棕/米', '白', '灰', '黑'];

  const filtered = brandColors.filter((c: any) => {
    if (searchText) {
      const q = searchText.toLowerCase();
      if (!c.code.toLowerCase().includes(q) && !c.hex.toLowerCase().includes(q)) return false;
    }
    if (categoryFilter && getColorCategory(c.hex) !== categoryFilter) return false;
    return true;
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setDetailColor(null); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="h-full flex flex-col bg-[#f8f6f3]">
      <header className="bg-white border-b border-[#e8e3dc] px-3 sm:px-5 py-2 sm:py-3 flex items-center gap-2 sm:gap-3 shrink-0">
        <Link to="/" className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 shrink-0">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
          返回
        </Link>
        <div className="h-4 w-px bg-gray-200" />
        <h1 className="text-sm font-bold text-gray-800 truncate">品牌色卡浏览</h1>
      </header>

      <div className="flex-1 p-3 sm:p-4 overflow-y-auto">
        {/* 品牌切换：移动端横滚 */}
        <div className="flex gap-1.5 mb-3 overflow-x-auto pb-1 scrollbar-none">
          {BRANDS.map((brand) => (
            <button key={brand.id} onClick={() => { setSelectedBrand(brand.id); setSearchText(''); setCategoryFilter(''); }}
              className={`shrink-0 px-2.5 sm:px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                selectedBrand === brand.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >{brand.name} <span className="opacity-60">({brand.colorCount})</span></button>
          ))}
        </div>

        {/* 颜色分类 */}
        <div className="flex gap-1 mb-3 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => (
            <button key={cat || 'all'} onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 px-2 py-1 text-[10px] rounded-lg transition-colors ${
                categoryFilter === cat ? 'bg-gray-700 text-white' : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
            >{cat || '全部'}</button>
          ))}
        </div>

        <input type="text" value={searchText} onChange={(e) => { setSearchText(e.target.value); setCategoryFilter(''); }}
          placeholder="搜索色号..."
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent bg-white"
        />

        {filtered.length > 0 ? (
          <>
            <div className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1.5 sm:gap-2">
              {filtered.map((color: any) => (
                <div key={color.code}
                  onClick={() => setDetailColor(color)}
                  className="bg-white rounded-lg border border-gray-100 p-1.5 sm:p-2 text-center hover:shadow-md hover:border-gray-200 transition-all cursor-pointer"
                >
                  <div className="w-full aspect-square rounded-md border border-gray-50 mb-1 sm:mb-1.5" style={{ backgroundColor: color.hex }} />
                  <p className="text-[9px] sm:text-[10px] font-mono font-semibold text-gray-700 truncate">{color.code}</p>
                </div>
              ))}
            </div>
            <p className="text-[10px] sm:text-xs text-gray-400 mt-3">共 {filtered.length} 种颜色 · 点击色块查看详情</p>
          </>
        ) : (
          <p className="text-center text-gray-400 py-12 text-sm">
            {brandColors.length === 0 ? '该品牌色卡数据正在收集中...' : '未找到匹配的颜色'}
          </p>
        )}
      </div>

      {detailColor && <ColorDetail color={detailColor} onClose={() => setDetailColor(null)} />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/colors" element={<ColorChartPage />} />
      </Routes>
    </BrowserRouter>
  );
}
