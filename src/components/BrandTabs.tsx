/**
 * 品牌选项卡组件
 * 顶部切换不同拼豆品牌
 */

import { BRANDS } from '../data/brands';
import { usePatternStore } from '../stores/patternStore';

/** 每个品牌的代表色（用于标签上的小圆点） */
const brandColors: Record<string, string> = {
  'mard': '#FF7043',
  'coco': '#8D6E63',
  'manman': '#FFD600',
  'panpan': '#EF5350',
  'mixiaowo': '#AB47BC',
  'shishi': '#FFA726',
};

export function BrandTabs() {
  const selectedBrand = usePatternStore((s) => s.selectedBrand);
  const setSelectedBrand = usePatternStore((s) => s.setSelectedBrand);

  return (
    <div className="flex flex-wrap gap-1.5 px-4 py-2.5 bg-white border-b border-[#e8e3dc]">
      {BRANDS.map((brand) => {
        const isActive = selectedBrand === brand.id;
        const dotColor = brandColors[brand.id] || '#6366f1';
        return (
          <button
            key={brand.id}
            onClick={() => setSelectedBrand(brand.id)}
            className={`
              inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-medium transition-all
              ${isActive
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100 border border-gray-200/60'
              }
            `}
            title={`${brand.nameCn} - ${brand.description} (${brand.colorCount}色)`}
          >
            {/* 品牌代表色小圆点 */}
            <span
              className={`w-2 h-2 rounded-full ${isActive ? 'opacity-80' : 'opacity-60'}`}
              style={{ backgroundColor: isActive ? '#fff' : dotColor }}
            />
            <span>{brand.name}</span>
            <span className={`text-[10px] ${isActive ? 'text-indigo-200' : 'text-gray-400'}`}>
              {brand.colorCount}
            </span>
          </button>
        );
      })}
    </div>
  );
}
