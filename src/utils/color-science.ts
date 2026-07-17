/**
 * 颜色科学计算工具
 * 包含：RGB ↔ Lab 转换、CIEDE2000 色差计算
 */

/** RGB 颜色（0-255） */
export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/** Lab 颜色空间 */
export interface LabColor {
  l: number;
  a: number;
  b: number;
}

/** 将 HEX 颜色字符串转为 RGB 对象 */
export function hexToRgb(hex: string): RgbColor {
  // 去掉 # 号
  const h = hex.replace(/^#/, '');
  const num = parseInt(h, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/** 将 RGB 转为 sRGB 线性值 */
function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** XYZ 空间（D65 标准照明体） */
interface XyzColor {
  x: number;
  y: number;
  z: number;
}

/** 将 RGB 转为 XYZ（D65） */
function rgbToXyz(rgb: RgbColor): XyzColor {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);

  return {
    x: 0.4124564 * r + 0.3575761 * g + 0.1804375 * b,
    y: 0.2126729 * r + 0.7151522 * g + 0.0721750 * b,
    z: 0.0193339 * r + 0.1191920 * g + 0.9503041 * b,
  };
}

/** 将 XYZ 转为 Lab（D65） */
function xyzToLab(xyz: XyzColor): LabColor {
  const xn = 0.95047;
  const yn = 1.0;
  const zn = 1.08883;

  const fx = xyz.x / xn > 0.008856 ? Math.cbrt(xyz.x / xn) : (7.787 * xyz.x / xn + 16 / 116);
  const fy = xyz.y / yn > 0.008856 ? Math.cbrt(xyz.y / yn) : (7.787 * xyz.y / yn + 16 / 116);
  const fz = xyz.z / zn > 0.008856 ? Math.cbrt(xyz.z / zn) : (7.787 * xyz.z / zn + 16 / 116);

  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/** RGB 直接转 Lab */
export function rgbToLab(rgb: RgbColor): LabColor {
  return xyzToLab(rgbToXyz(rgb));
}

/**
 * CIEDE2000 色差计算公式
 * 参考：https://en.wikipedia.org/wiki/Color_difference#CIEDE2000
 */
export function ciede2000(lab1: LabColor, lab2: LabColor): number {
  const { l: l1, a: a1, b: b1 } = lab1;
  const { l: l2, a: a2, b: b2 } = lab2;

  // 加权因子
  const kl = 1.0;
  const kc = 1.0;
  const kh = 1.0;

  // 计算 C1、C2（彩度）
  const c1 = Math.sqrt(a1 * a1 + b1 * b1);
  const c2 = Math.sqrt(a2 * a2 + b2 * b2);

  // 平均彩度
  const cAvg = (c1 + c2) / 2;

  // G 因子
  const g = 0.5 * (1 - Math.sqrt(Math.pow(cAvg, 7) / (Math.pow(cAvg, 7) + Math.pow(25, 7))));

  // 修正 a 值
  const a1Prime = a1 * (1 + g);
  const a2Prime = a2 * (1 + g);

  // 修正彩度
  const c1Prime = Math.sqrt(a1Prime * a1Prime + b1 * b1);
  const c2Prime = Math.sqrt(a2Prime * a2Prime + b2 * b2);

  // 修正色相角
  let h1Prime = Math.atan2(b1, a1Prime) * (180 / Math.PI);
  let h2Prime = Math.atan2(b2, a2Prime) * (180 / Math.PI);
  if (h1Prime < 0) h1Prime += 360;
  if (h2Prime < 0) h2Prime += 360;

  // 平均色相角
  let hDiff = Math.abs(h1Prime - h2Prime);
  let hAvgPrime: number;
  if (hDiff <= 180) {
    hAvgPrime = (h1Prime + h2Prime) / 2;
  } else {
    hAvgPrime = (h1Prime + h2Prime + 360) / 2;
  }

  // T 因子
  const t = 1
    - 0.17 * Math.cos((hAvgPrime - 30) * Math.PI / 180)
    + 0.24 * Math.cos(2 * hAvgPrime * Math.PI / 180)
    + 0.32 * Math.cos((3 * hAvgPrime + 6) * Math.PI / 180)
    - 0.20 * Math.cos((4 * hAvgPrime - 63) * Math.PI / 180);

  // Δ 值
  const deltaL = l2 - l1;
  const deltaC = c2Prime - c1Prime;

  let deltaH: number;
  const hPrimeDiff = h2Prime - h1Prime;
  if (c1Prime * c2Prime === 0) {
    deltaH = 0;
  } else if (hDiff <= 180) {
    deltaH = hPrimeDiff;
  } else if (hPrimeDiff > 180) {
    deltaH = hPrimeDiff - 360;
  } else {
    deltaH = hPrimeDiff + 360;
  }

  const deltaHPrime = 2 * Math.sqrt(c1Prime * c2Prime) * Math.sin(deltaH * Math.PI / 360);

  // 平均亮度
  const lAvgPrime = (l1 + l2) / 2;
  const cAvgPrime = (c1Prime + c2Prime) / 2;

  // SL、SC、SH
  const sl = 1 + (0.015 * Math.pow(lAvgPrime - 50, 2)) / Math.sqrt(20 + Math.pow(lAvgPrime - 50, 2));
  const sc = 1 + 0.045 * cAvgPrime;
  const sh = 1 + 0.015 * cAvgPrime * t;

  // RT 旋转项
  const deltaTheta = 30 * Math.exp(-Math.pow((hAvgPrime - 275) / 25, 2));
  const rc = 2 * Math.sqrt(Math.pow(cAvgPrime, 7) / (Math.pow(cAvgPrime, 7) + Math.pow(25, 7)));
  const rt = -rc * Math.sin(2 * deltaTheta * Math.PI / 180);

  // 最终色差值
  return Math.sqrt(
    Math.pow(deltaL / (kl * sl), 2) +
    Math.pow(deltaC / (kc * sc), 2) +
    Math.pow(deltaHPrime / (kh * sh), 2) +
    rt * (deltaC / (kc * sc)) * (deltaHPrime / (kh * sh))
  );
}

/** 计算两个 HEX 色值之间的 CIEDE2000 色差 */
export function hexColorDiff(hex1: string, hex2: string): number {
  const lab1 = xyzToLab(rgbToXyz(hexToRgb(hex1)));
  const lab2 = xyzToLab(rgbToXyz(hexToRgb(hex2)));
  return ciede2000(lab1, lab2);
}

/** 根据 HEX 值返回色系分类名称 */
export function getColorCategory(hex: string): string {
  const h = parseInt(hex.slice(1), 16);
  const r = (h >> 16) & 255, g = (h >> 8) & 255, b = h & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);

  // 黑白灰
  if (max - min < 30 && max > 200) return '白';
  if (max - min < 30 && max > 100) return '灰';
  if (max - min < 30 && max <= 100) return '黑';

  // 红/粉
  if (r >= 150 && g < 120 && b < 150) return '红/粉';
  if (r > 180 && g < 80 && b < 120) return '红/粉';

  // 橙/黄
  if (r > 180 && g > 100 && b < 80) return '橙/黄';
  if (r > 200 && g > 160 && b < 100) return '橙/黄';
  if (r > 150 && g > 120 && b < 60 && r > g) return '橙/黄';

  // 绿
  if (g > r && g > b && g > 80) return '绿';

  // 蓝/紫
  if (b > 100 && b > g && b > r) return '蓝/紫';
  if (b > 80 && r > b - 50 && r < b) return '蓝/紫';

  // 棕/米
  if (r > 100 && g > 80 && b < 150 && r > b && Math.abs(r - g) < 60) return '棕/米';

  return '其他';
}
