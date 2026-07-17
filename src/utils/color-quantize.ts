/**
 * 颜色量化工具
 * 中位切分法（Median Cut）+ K-Means 聚类
 */

import type { BeadColor } from '../data/brands';
import type { LabColor } from './color-science';
import { hexToRgb, rgbToLab } from './color-science';

interface ColorEntry {
  color: BeadColor;
  lab: LabColor;
}

/**
 * 中位切分法选择 N 种代表色
 */
export function medianCutQuantize(colors: BeadColor[], targetCount: number): BeadColor[] {
  if (colors.length <= targetCount) return colors;
  if (targetCount <= 0) return [];

  const entries: ColorEntry[] = colors.map((c) => ({
    color: c, lab: rgbToLab(hexToRgb(c.hex)),
  }));

  function cut(items: ColorEntry[], depth: number): ColorEntry[][] {
    if (items.length <= 1 || depth >= Math.ceil(Math.log2(targetCount))) return [items];
    const axis = depth % 3;
    items.sort((a, b) => {
      const va = axis === 0 ? a.lab.l : axis === 1 ? a.lab.a : a.lab.b;
      const vb = axis === 0 ? b.lab.l : axis === 1 ? b.lab.a : b.lab.b;
      return va - vb;
    });
    const mid = Math.floor(items.length / 2);
    return [...cut(items.slice(0, mid), depth + 1), ...cut(items.slice(mid), depth + 1)];
  }

  const buckets = cut(entries, 0);
  const result: BeadColor[] = [];
  for (const bucket of buckets) {
    if (bucket.length === 0) continue;
    const avgL = bucket.reduce((s, e) => s + e.lab.l, 0) / bucket.length;
    const avgA = bucket.reduce((s, e) => s + e.lab.a, 0) / bucket.length;
    const avgB = bucket.reduce((s, e) => s + e.lab.b, 0) / bucket.length;
    let bestIdx = 0, bestDist = Infinity;
    for (let i = 0; i < bucket.length; i++) {
      const d = (bucket[i].lab.l - avgL) ** 2 + (bucket[i].lab.a - avgA) ** 2 + (bucket[i].lab.b - avgB) ** 2;
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }
    result.push(bucket[bestIdx].color);
  }

  if (result.length < targetCount) {
    const usedCodes = new Set(result.map((c) => c.code));
    for (const c of colors) {
      if (result.length >= targetCount) break;
      if (!usedCodes.has(c.code)) { result.push(c); usedCodes.add(c.code); }
    }
  }
  return result.slice(0, targetCount);
}

/**
 * K-Means 聚类选择 N 种代表色
 * 根据图片实际颜色分布迭代优化，选出最优的 N 种品牌色
 */
export function kMeansQuantize(
  colors: BeadColor[],
  targetCount: number,
  pixelColors: { r: number; g: number; b: number }[]
): BeadColor[] {
  if (colors.length <= targetCount) return colors;
  if (targetCount <= 0) return [];
  if (pixelColors.length === 0) return colors.slice(0, targetCount);

  // 品牌色 Lab 缓存
  const palette: ColorEntry[] = colors.map((c) => ({
    color: c, lab: rgbToLab(hexToRgb(c.hex)),
  }));

  // 图片像素转 Lab
  const pixels: LabColor[] = pixelColors.map((p) => rgbToLab(p));

  // 初始化 K 个中心（在品牌 Lab 空间均匀采样）
  const sorted = [...palette].sort((a, b) => a.lab.l - b.lab.l);
  const step = Math.max(1, Math.floor(sorted.length / targetCount));
  let centroids: LabColor[] = [];
  for (let i = 0; i < targetCount; i++) {
    centroids.push({ ...sorted[Math.min(i * step, sorted.length - 1)].lab });
  }

  const maxIter = 20;
  const assignments = new Array(pixels.length).fill(0);

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    for (let i = 0; i < pixels.length; i++) {
      let bestIdx = 0, bestDist = Infinity;
      for (let k = 0; k < centroids.length; k++) {
        const dl = pixels[i].l - centroids[k].l;
        const da = pixels[i].a - centroids[k].a;
        const db = pixels[i].b - centroids[k].b;
        const dist = dl * dl + da * da + db * db;
        if (dist < bestDist) { bestDist = dist; bestIdx = k; }
      }
      if (assignments[i] !== bestIdx) { changed = true; assignments[i] = bestIdx; }
    }
    if (!changed) break;

    const sums = centroids.map(() => ({ l: 0, a: 0, b: 0, count: 0 }));
    for (let i = 0; i < pixels.length; i++) {
      const k = assignments[i];
      sums[k].l += pixels[i].l;
      sums[k].a += pixels[i].a;
      sums[k].b += pixels[i].b;
      sums[k].count++;
    }
    for (let k = 0; k < centroids.length; k++) {
      if (sums[k].count > 0) {
        centroids[k] = {
          l: sums[k].l / sums[k].count,
          a: sums[k].a / sums[k].count,
          b: sums[k].b / sums[k].count,
        };
      }
    }
  }

  // 每个聚类中心映射到最近品牌色
  const usedCodes = new Set<string>();
  const result: BeadColor[] = [];
  for (const c of centroids) {
    let bestColor: BeadColor | null = null;
    let bestDist = Infinity;
    for (const entry of palette) {
      if (usedCodes.has(entry.color.code)) continue;
      const dl = c.l - entry.lab.l;
      const da = c.a - entry.lab.a;
      const db = c.b - entry.lab.b;
      const dist = dl * dl + da * da + db * db;
      if (dist < bestDist) { bestDist = dist; bestColor = entry.color; }
    }
    if (bestColor) { result.push(bestColor); usedCodes.add(bestColor.code); }
  }

  if (result.length < targetCount) {
    for (const c of colors) {
      if (result.length >= targetCount) break;
      if (!usedCodes.has(c.code)) { result.push(c); usedCodes.add(c.code); }
    }
  }
  return result;
}
