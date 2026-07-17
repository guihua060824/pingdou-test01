/**
 * Zustand 状态管理：拼豆图纸生成器的全局状态
 */

import { create } from 'zustand';
import type { BeadColor } from '../data/brands';

/** 图纸生成参数 */
export interface PatternParams {
  width: number;
  height: number;
  maxColors: number;
  algorithm: 'nearest' | 'average' | 'floyd-steinberg';
  edgeEnhance: boolean;
  backgroundColor: string;
  showGrid: boolean;
  showLabel: boolean;
  quantizeMethod: 'median-cut' | 'k-means';
}

export interface PixelInfo {
  color: BeadColor;
  originalHex: string;
  x: number;
  y: number;
}

export interface UsedColorInfo {
  color: BeadColor;
  count: number;
}

export interface PatternState {
  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;

  uploadedImage: string | null;
  imageFile: File | null;
  imageWidth: number;
  imageHeight: number;
  setImage: (dataUrl: string, file: File, width: number, height: number) => void;
  clearImage: () => void;

  // 裁剪
  originalImage: string | null;
  cropInfo: { x: number; y: number; w: number; h: number } | null;
  setCroppedImage: (dataUrl: string, x: number, y: number, w: number, h: number) => void;

  params: PatternParams;
  updateParams: (partial: Partial<PatternParams>) => void;

  pixelColors: PixelInfo[] | null;
  usedColors: UsedColorInfo[] | null;
  totalPixels: number;
  isGenerating: boolean;
  progress: number;
  setResult: (pixels: PixelInfo[], used: UsedColorInfo[], total: number) => void;
  setGenerating: (v: boolean) => void;
  setProgress: (v: number) => void;
  clearResult: () => void;
}

export const usePatternStore = create<PatternState>((set) => ({
  selectedBrand: 'perler',
  setSelectedBrand: (brand) => {
    set({ selectedBrand: brand, pixelColors: null, usedColors: null });
  },

  uploadedImage: null,
  imageFile: null,
  imageWidth: 0,
  imageHeight: 0,
  setImage: (dataUrl, file, width, height) => {
    set({
      originalImage: null,
      cropInfo: null,
      uploadedImage: dataUrl,
      imageFile: file,
      imageWidth: width,
      imageHeight: height,
      pixelColors: null,
      usedColors: null,
    });
  },
  clearImage: () => {
    set({
      originalImage: null,
      cropInfo: null,
      uploadedImage: null,
      imageFile: null,
      imageWidth: 0,
      imageHeight: 0,
      pixelColors: null,
      usedColors: null,
    });
  },

  // 裁剪
  originalImage: null,
  cropInfo: null,
  setCroppedImage: (dataUrl, x, y, w, h) => {
    set((state) => ({
      originalImage: state.originalImage || state.uploadedImage,
      cropInfo: { x, y, w, h },
      uploadedImage: dataUrl,
      imageWidth: w,
      imageHeight: h,
      pixelColors: null,
      usedColors: null,
    }));
  },

  params: {
    width: 29,
    height: 29,
    maxColors: 0,
    algorithm: 'nearest',
    edgeEnhance: false,
    backgroundColor: '#FFFFFF',
    showGrid: true,
    showLabel: false,
    quantizeMethod: 'median-cut',
  },
  updateParams: (partial) => {
    set((state) => ({
      params: { ...state.params, ...partial },
      pixelColors: null,
      usedColors: null,
    }));
  },

  pixelColors: null,
  usedColors: null,
  totalPixels: 0,
  isGenerating: false,
  progress: 0,
  setResult: (pixels, used, total) => {
    set({ pixelColors: pixels, usedColors: used, totalPixels: total, isGenerating: false, progress: 100 });
  },
  setGenerating: (v) => set({ isGenerating: v, progress: v ? 0 : 0 }),
  setProgress: (v) => set({ progress: v }),
  clearResult: () => {
    set({ pixelColors: null, usedColors: null, totalPixels: 0 });
  },
}));
