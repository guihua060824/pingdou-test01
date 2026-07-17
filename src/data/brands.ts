/** 品牌元信息 */
export interface BrandInfo {
  id: string;
  name: string;
  nameCn: string;
  description: string;
  colorCount: number;
  beadSize: string;
}

export interface BeadColor {
  code: string;
  hex: string;
  /** 中文名称（可选，部分数据源有） */
  name_cn?: string;
  /** 英文名称（可选） */
  name_en?: string;
}

/**
 * 品牌列表（数据来源: dehumaker.cn 德虎造物色卡对照表）
 * 包含6大国产品牌的完整色号对照
 */
export const BRANDS: BrandInfo[] = [
  { id: 'mard', name: 'MARD', nameCn: 'MARD', description: '国产拼豆品牌', colorCount: 295, beadSize: '5mm' },
  { id: 'coco', name: 'COCO', nameCn: '可可拼豆', description: '国产拼豆品牌', colorCount: 291, beadSize: '5mm' },
  { id: 'manman', name: '漫漫', nameCn: '漫漫', description: '国产拼豆品牌', colorCount: 290, beadSize: '5mm' },
  { id: 'panpan', name: '盼盼', nameCn: '盼盼拼豆', description: '国产品牌', colorCount: 291, beadSize: '5mm' },
  { id: 'mixiaowo', name: '咪小窝', nameCn: '咪小窝', description: '国产拼豆品牌', colorCount: 291, beadSize: '5mm' },
  { id: 'shishi', name: '柿柿', nameCn: '柿柿', description: '国产拼豆品牌', colorCount: 220, beadSize: '5mm' },
];
