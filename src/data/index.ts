import type { BeadColor } from './brands';
import { MARD_COLORS } from './mard';
import { COCO_COLORS } from './coco';
import { MANMAN_COLORS } from './manman';
import { PANPAN_COLORS } from './panpan';
import { MIXIAOWO_COLORS } from './mixiaowo';
import { SHISHI_COLORS } from './shishi';

/** 品牌 ID 到色卡数据的映射 */
const brandColorMap: Record<string, BeadColor[]> = {
  'mard': MARD_COLORS,
  'coco': COCO_COLORS,
  'manman': MANMAN_COLORS,
  'panpan': PANPAN_COLORS,
  'mixiaowo': MIXIAOWO_COLORS,
  'shishi': SHISHI_COLORS,
};

export function getBrandColors(brandId: string): BeadColor[] {
  return brandColorMap[brandId] || [];
}
