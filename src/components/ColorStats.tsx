/**
 * 色卡统计面板
 * 展示使用到的颜色列表、颗数统计、百分比
 */

import { usePatternStore } from '../stores/patternStore';
import { hexToRgb } from '../utils/color-science';

export function ColorStats() {
  const usedColors = usePatternStore((s) => s.usedColors);
  const totalPixels = usePatternStore((s) => s.totalPixels);
  const pixelColors = usePatternStore((s) => s.pixelColors);

  const handleCopyList = async () => {
    if (!usedColors) return;
    const text = usedColors
      .map((item) => `${item.color.code} ${item.color.name_cn ?? item.color.code}(${item.color.name_en ?? item.color.code}) ${item.count}颗`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(`颜色清单（共${totalPixels}颗，${usedColors.length}种颜色）：\n${text}`);
      alert('已复制到剪贴板');
    } catch {
      alert('复制失败，请手动复制');
    }
  };

  if (!pixelColors || !usedColors) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm gap-2">
        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"
          />
        </svg>
        <span>生成图纸后显示颜色统计</span>
      </div>
    );
  }

  const maxCount = usedColors[0]?.count || 1;

  return (
    <div className="flex flex-col h-full">
      {/* 头部统计 */}
      <div className="mb-3 pb-3 border-b border-gray-100">
        <h3 className="text-sm font-medium text-gray-700">颜色统计</h3>
        <div className="flex items-end gap-3 mt-1">
          <div className="text-center">
            <p className="text-lg font-bold text-indigo-600 leading-none">{usedColors.length}</p>
            <p className="text-xs text-gray-400 mt-0.5">种颜色</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-gray-700 leading-none">{totalPixels}</p>
            <p className="text-xs text-gray-400 mt-0.5">总颗数</p>
          </div>
        </div>
      </div>

      {/* 颜色列表 */}
      <div className="flex-1 overflow-y-auto space-y-1 min-h-0 pr-1">
        {usedColors.map((item) => {
          const percent = Math.round((item.count / totalPixels) * 100);
          const barWidth = Math.max(3, (item.count / maxCount) * 100);
          const rgb = hexToRgb(item.color.hex);
          const isLight = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255 > 0.6;

          return (
            <div
              key={item.color.code}
              className="group flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-50 text-sm"
              title={`${item.color.code} ${item.color.name_cn ?? item.color.code} (${item.color.name_en ?? item.color.code})\nHEX: ${item.color.hex}\n${item.count}颗 (${percent}%)`}
            >
              {/* 色块 */}
              <div
                className="w-5 h-5 rounded border border-gray-200 flex-shrink-0 relative overflow-hidden"
                style={{ backgroundColor: item.color.hex }}
              >
                {/* 占比条 */}
                <div
                  className="absolute bottom-0 left-0 right-0 opacity-30"
                  style={{
                    height: `${Math.max(2, percent)}%`,
                    backgroundColor: isLight ? '#000' : '#fff',
                  }}
                />
              </div>

              {/* 色号 + 名称 */}
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-700 truncate">
                  <span className="font-mono font-medium">{item.color.code}</span>{' '}
                  <span className="text-gray-400">{item.color.name_cn ?? item.color.code}</span>
                </p>
              </div>

              {/* 占比条（外部） */}
              <div className="hidden sm:block w-12 h-1.5 bg-gray-100 rounded-full overflow-hidden flex-shrink-0">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: item.color.hex,
                  }}
                />
              </div>

              {/* 颗数 */}
              <span className="text-xs text-gray-600 font-mono flex-shrink-0 w-10 text-right">
                {item.count}
              </span>
            </div>
          );
        })}
      </div>

      {/* 底部按钮 */}
      <button
        onClick={handleCopyList}
        className="mt-3 w-full py-1.5 text-xs text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-200 transition-colors active:bg-indigo-200"
      >
        复制颜色清单
      </button>
    </div>
  );
}
