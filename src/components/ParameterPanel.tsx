/**
 * 参数设置面板
 */

import { usePatternStore } from '../stores/patternStore';

export function ParameterPanel() {
  const params = usePatternStore((s) => s.params);
  const updateParams = usePatternStore((s) => s.updateParams);
  const uploadedImage = usePatternStore((s) => s.uploadedImage);

  return (
    <div className="space-y-4">
      {/* 画布尺寸 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          画布尺寸（颗数）
        </label>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <input
              type="number"
              min={8}
              max={200}
              value={params.width}
              onChange={(e) => {
                const v = Math.min(200, Math.max(8, parseInt(e.target.value) || 8));
                updateParams({ width: v });
              }}
              className="w-full px-2 py-1 text-sm border border-gray-300 rounded text-center"
            />
          </div>
          <span className="text-gray-400 flex-shrink-0">×</span>
          <div className="flex-1">
            <input
              type="number"
              min={8}
              max={200}
              value={params.height}
              onChange={(e) => {
                const v = Math.min(200, Math.max(8, parseInt(e.target.value) || 8));
                updateParams({ height: v });
              }}
              className="w-full px-2 py-1 text-sm border border-gray-300 rounded text-center"
            />
          </div>
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-xs text-gray-400">总颗数: {params.width * params.height}</span>
          <div className="flex gap-1">
            {[29, 48, 58, 80].map((s) => (
              <button
                key={s}
                onClick={() => updateParams({ width: s, height: s })}
                className={`px-1.5 py-0.5 text-xs rounded ${
                  params.width === s && params.height === s
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {s}×{s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 颜色数量限制 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          颜色数量限制
        </label>
        <select
          value={params.maxColors}
          onChange={(e) => updateParams({ maxColors: parseInt(e.target.value) })}
          className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
        >
          <option value={0}>全部可用色</option>
          <option value={8}>8 色</option>
          <option value={12}>12 色</option>
          <option value={16}>16 色</option>
          <option value={24}>24 色</option>
          <option value={32}>32 色</option>
        </select>
      </div>

      {/* 像素化算法 */}

      {/* 量化方法 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          颜色量化方法
        </label>
        <select
          value={params.quantizeMethod}
          onChange={(e) => updateParams({ quantizeMethod: e.target.value as any })}
          className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
        >
          <option value="median-cut">中位切分法（快速）</option>
          <option value="k-means">K-Means 聚类（更准确）</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          像素化算法
        </label>
        <select
          value={params.algorithm}
          onChange={(e) => updateParams({ algorithm: e.target.value as any })}
          className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
        >
          <option value="nearest">最近邻采样（边缘锐利）</option>
          <option value="average">区域平均色（更平滑）</option>
          <option value="floyd-steinberg">Floyd-Steinberg 抖动</option>
        </select>
      </div>

      {/* 背景色 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          背景色
        </label>
          <div className="flex items-center gap-2">
          <input
            type="color"
            value={params.backgroundColor}
            onChange={(e) => updateParams({ backgroundColor: e.target.value })}
            className="w-9 h-9 p-0.5 border border-gray-300 rounded cursor-pointer"
          />
          <span className="text-xs text-gray-500 font-mono">{params.backgroundColor}</span>
          <label className="flex items-center gap-1.5 ml-auto cursor-pointer">
            <input
              type="radio"
              name="bgType"
              checked={params.backgroundColor === '#FFFFFF'}
              onChange={() => updateParams({ backgroundColor: '#FFFFFF' })}
              className="w-3 h-3"
            />
            <span className="text-xs text-gray-500">白色</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="bgType"
              checked={params.backgroundColor !== '#FFFFFF' && params.backgroundColor !== 'transparent'}
              onChange={() => updateParams({ backgroundColor: '#E5E7EB' })}
            />
            <span className="text-xs text-gray-500">其他</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="bgType"
              checked={params.backgroundColor === 'transparent'}
              onChange={() => updateParams({ backgroundColor: 'transparent' })}
              className="w-3 h-3"
            />
            <span className="text-xs text-gray-500">其他</span>
          </label>
        </div>
      </div>

      {/* 选项开关 */}
      <div className="space-y-2 pt-1">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={params.showGrid}
            onChange={(e) => updateParams({ showGrid: e.target.checked })}
            className="rounded border-gray-300"
          />
          <span className="text-sm text-gray-700">显示网格线</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={params.showLabel}
            onChange={(e) => updateParams({ showLabel: e.target.checked })}
            className="rounded border-gray-300"
          />
          <span className="text-sm text-gray-700">显示色号标注</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={params.edgeEnhance}
            onChange={(e) => updateParams({ edgeEnhance: e.target.checked })}
            className="rounded border-gray-300"
          />
          <span className="text-sm text-gray-700">边缘增强</span>
        </label>
      </div>

      {/* 生成按钮 */}
      <button
        disabled={!uploadedImage}
        onClick={() => window.dispatchEvent(new CustomEvent('generate-pattern'))}
        className={`
          w-full py-2 px-4 rounded-lg text-sm font-medium transition-colors mt-2
          ${uploadedImage
            ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800'
            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }
        `}
      >
        生成图纸
      </button>
    </div>
  );
}
