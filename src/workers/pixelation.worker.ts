/**
 * Web Worker: 图片像素化 + 颜色映射
 */

import type { BeadColor } from '../data/brands';
import { hexToRgb, rgbToLab, ciede2000 } from '../utils/color-science';
import type { LabColor, RgbColor } from '../utils/color-science';
import { medianCutQuantize, kMeansQuantize } from '../utils/color-quantize';

interface WorkerMessage {
  type: 'process';
  imageData: ImageData;
  colors: BeadColor[];
  maxColors: number;
  algorithm: 'nearest' | 'average' | 'floyd-steinberg';
  edgeEnhance: boolean;
  quantizeMethod: 'median-cut' | 'k-means';
  width: number;
  height: number;
}

interface WorkerResponse {
  type: 'result';
  pixelColors: PixelInfo[];
  usedColors: UsedColorInfo[];
  totalPixels: number;
}

interface PixelInfo {
  color: BeadColor;
  originalHex: string;
  x: number;
  y: number;
}

interface UsedColorInfo {
  color: BeadColor;
  count: number;
}

interface ColorEntry {
  color: BeadColor;
  lab: LabColor;
}

let cachedColorEntries: ColorEntry[] = [];

function buildColorCache(colors: BeadColor[]): void {
  cachedColorEntries = colors.map((c) => ({ color: c, lab: rgbToLab(hexToRgb(c.hex)) }));
}

function findNearestColor(targetRgb: RgbColor): BeadColor {
  const targetLab = rgbToLab(targetRgb);
  let bestColor = cachedColorEntries[0].color;
  let bestDist = Infinity;
  for (const entry of cachedColorEntries) {
    const dist = ciede2000(entry.lab, targetLab);
    if (dist < bestDist) { bestDist = dist; bestColor = entry.color; }
  }
  return bestColor;
}

function computeEdgeStrength(pixelData: Uint8ClampedArray, width: number, height: number): Float32Array {
  const gray = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    gray[i] = 0.299 * pixelData[idx] + 0.587 * pixelData[idx + 1] + 0.114 * pixelData[idx + 2];
  }
  const edges = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const gx = -gray[i - width - 1] + gray[i - width + 1] - 2 * gray[i - 1] + 2 * gray[i + 1] - gray[i + width - 1] + gray[i + width + 1];
      const gy = -gray[i - width - 1] - 2 * gray[i - width] - gray[i - width + 1] + gray[i + width - 1] + 2 * gray[i + width] + gray[i + width + 1];
      edges[i] = Math.sqrt(gx * gx + gy * gy);
    }
  }
  let maxEdge = 0;
  for (let i = 0; i < edges.length; i++) { if (edges[i] > maxEdge) maxEdge = edges[i]; }
  if (maxEdge > 0) { for (let i = 0; i < edges.length; i++) { edges[i] /= maxEdge; } }
  return edges;
}

function processImage(data: WorkerMessage): WorkerResponse {
  const { imageData, colors, maxColors, algorithm, edgeEnhance, width, height, quantizeMethod } = data;
  const pixelData = imageData.data;

  // 颜色量化
  let activeColors: BeadColor[];
  if (maxColors > 0 && maxColors < colors.length) {
    if (quantizeMethod === 'k-means') {
      const pixelRgbs: { r: number; g: number; b: number }[] = [];
      for (let i = 0; i < width * height; i++) {
        const idx = i * 4;
        pixelRgbs.push({ r: pixelData[idx], g: pixelData[idx + 1], b: pixelData[idx + 2] });
      }
      activeColors = kMeansQuantize(colors, maxColors, pixelRgbs);
    } else {
      activeColors = medianCutQuantize(colors, maxColors);
    }
  } else {
    activeColors = colors;
  }

  buildColorCache(activeColors);

  // 边缘增强
  let edgeStrength: Float32Array | null = null;
  if (edgeEnhance) {
    edgeStrength = computeEdgeStrength(pixelData, width, height);
  }

  const totalPixels = width * height;
  const pixelColors: PixelInfo[] = [];
  const colorCountMap = new Map<string, number>();

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      let r = pixelData[idx];
      let g = pixelData[idx + 1];
      let b = pixelData[idx + 2];

      if (edgeStrength) {
        const edge = edgeStrength[y * width + x];
        if (edge > 0.3) {
          const factor = 1 + edge * 0.4;
          r = Math.min(255, Math.max(0, Math.round(128 + (r - 128) * factor)));
          g = Math.min(255, Math.max(0, Math.round(128 + (g - 128) * factor)));
          b = Math.min(255, Math.max(0, Math.round(128 + (b - 128) * factor)));
        }
      }

      let matchedColor: BeadColor;

      if (algorithm === 'floyd-steinberg') {
        matchedColor = findNearestColor({ r, g, b });
        const mcRgb = hexToRgb(matchedColor.hex);
        const errR = r - mcRgb.r, errG = g - mcRgb.g, errB = b - mcRgb.b;
        const distrib = (tx: number, ty: number, ratio: number) => {
          if (tx >= 0 && tx < width && ty >= 0 && ty < height) {
            const didx = (ty * width + tx) * 4;
            pixelData[didx] = Math.min(255, Math.max(0, pixelData[didx] + errR * ratio));
            pixelData[didx + 1] = Math.min(255, Math.max(0, pixelData[didx + 1] + errG * ratio));
            pixelData[didx + 2] = Math.min(255, Math.max(0, pixelData[didx + 2] + errB * ratio));
          }
        };
        distrib(x + 1, y, 7 / 16); distrib(x - 1, y + 1, 3 / 16);
        distrib(x, y + 1, 5 / 16); distrib(x + 1, y + 1, 1 / 16);
      } else if (algorithm === 'average') {
        let sumR = 0, sumG = 0, sumB = 0, count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const sx = x + dx, sy = y + dy;
            if (sx >= 0 && sx < width && sy >= 0 && sy < height) {
              const sidx = (sy * width + sx) * 4;
              sumR += pixelData[sidx]; sumG += pixelData[sidx + 1]; sumB += pixelData[sidx + 2];
              count++;
            }
          }
        }
        matchedColor = findNearestColor({ r: Math.round(sumR / count), g: Math.round(sumG / count), b: Math.round(sumB / count) });
      } else {
        matchedColor = findNearestColor({ r, g, b });
      }

      const origHex = '#' + [pixelData[idx], pixelData[idx + 1], pixelData[idx + 2]]
        .map((v) => v.toString(16).padStart(2, '0')).join('');

      pixelColors.push({ color: matchedColor, originalHex: origHex, x, y });
      const code = matchedColor.code;
      colorCountMap.set(code, (colorCountMap.get(code) || 0) + 1);
    }
  }

  const usedColors: UsedColorInfo[] = [];
  for (const [code, count] of colorCountMap.entries()) {
    const color = activeColors.find((c) => c.code === code);
    if (color) usedColors.push({ color, count });
  }
  usedColors.sort((a, b) => b.count - a.count);

  return { type: 'result', pixelColors, usedColors, totalPixels };
}

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  if (e.data.type === 'process') {
    try {
      const result = processImage(e.data);
      self.postMessage(result);
    } catch (err) {
      self.postMessage({ type: 'error', message: err instanceof Error ? err.message : '处理失败' });
    }
  }
};
