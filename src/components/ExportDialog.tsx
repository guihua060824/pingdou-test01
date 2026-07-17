/** 导出选项弹窗 */
import { useState } from 'react';
import type { ExportOptions } from '../utils/export-types';

interface Props {
  defaultFormat: 'png' | 'pdf';
  onConfirm: (opts: ExportOptions) => void;
  onCancel: () => void;
}

export function ExportDialog({ defaultFormat, onConfirm, onCancel }: Props) {
  const [opts, setOpts] = useState<ExportOptions>({
    cellSize: 20,
    showLabels: true,
    showGrid: true,
    showLegend: true,
    format: defaultFormat,
  });

  const update = (partial: Partial<ExportOptions>) =>
    setOpts((o) => ({ ...o, ...partial }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onCancel}>
      <div className="bg-white rounded-xl shadow-2xl w-80 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-3 border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-800">导出选项</h3>
        </div>

        <div className="p-5 space-y-4">
          {/* 分辨率 */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">每颗像素大小</label>
            <div className="flex gap-1.5">
              {[12, 16, 20, 24, 32].map((s) => (
                <button
                  key={s}
                  onClick={() => update({ cellSize: s })}
                  className={`px-3 py-1 text-xs rounded-lg transition-colors ${
                    opts.cellSize === s
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {s}px
                </button>
              ))}
            </div>
          </div>

          {/* 开关选项 */}
          <div className="space-y-2.5">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={opts.showLabels}
                onChange={(e) => update({ showLabels: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-gray-300 text-indigo-600" />
              <span className="text-xs text-gray-700">标注色号</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={opts.showGrid}
                onChange={(e) => update({ showGrid: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-gray-300 text-indigo-600" />
              <span className="text-xs text-gray-700">显示网格线</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={opts.showLegend}
                onChange={(e) => update({ showLegend: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-gray-300 text-indigo-600" />
              <span className="text-xs text-gray-700">底部色卡图例</span>
            </label>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-gray-100 flex gap-2">
          <button onClick={onCancel}
            className="flex-1 py-1.5 text-xs text-gray-500 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
            取消
          </button>
          <button onClick={() => onConfirm(opts)}
            className="flex-1 py-1.5 text-xs text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors">
            导出
          </button>
        </div>
      </div>
    </div>
  );
}
