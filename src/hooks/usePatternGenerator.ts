/**
 * 图纸生成 Hook
 * 管理图片上传 → 像素化处理 → 结果展示的完整流程
 */

import { useCallback, useRef } from 'react';
import { usePatternStore } from '../stores/patternStore';
import { getBrandColors } from '../data/index';

/** Worker 消息类型 */
interface WorkerResult {
  type: 'result' | 'error';
  pixelColors?: any[];
  usedColors?: any[];
  totalPixels?: number;
  message?: string;
}

export function usePatternGenerator() {
  const workerRef = useRef<Worker | null>(null);
  const {
    uploadedImage,
    params,
    selectedBrand,
    setGenerating,
    setProgress,
    setResult,
  } = usePatternStore();

  /** 生成图纸 */
  const generatePattern = useCallback(async () => {
    if (!uploadedImage) return;

    const colors = getBrandColors(selectedBrand);
    if (colors.length === 0) {
      alert(`品牌 "${selectedBrand}" 的色卡数据尚未完善，请切换到其他品牌。`);
      return;
    }

    setGenerating(true);
    setProgress(5);

    try {
      // 加载图片
      const img = new Image();
      img.src = uploadedImage;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('图片加载失败'));
      });
      setProgress(20);

      // 缩放到目标像素尺寸
      const canvas = document.createElement('canvas');
      const w = params.width;
      const h = params.height;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('无法创建 Canvas 上下文');

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, w, h);
      setProgress(40);

      const imageData = ctx.getImageData(0, 0, w, h);
      setProgress(50);

      // 使用 Web Worker 处理
      const worker = new Worker(
        new URL('../workers/pixelation.worker.ts', import.meta.url),
        { type: 'module' }
      );
      workerRef.current = worker;

      const result = await new Promise<WorkerResult>((resolve, reject) => {
        worker.onmessage = (e: MessageEvent<WorkerResult>) => resolve(e.data);
        worker.onerror = (err) => reject(new Error(`Worker 错误: ${err.message}`));

        worker.postMessage({
          type: 'process',
          imageData: {
            data: imageData.data,
            width: imageData.width,
            height: imageData.height,
            colorSpace: 'srgb',
          },
          colors,
          maxColors: params.maxColors,
          algorithm: params.algorithm,
          edgeEnhance: params.edgeEnhance,
          width: imageData.width,
          quantizeMethod: params.quantizeMethod,
          height: imageData.height,
        });
      });

      setProgress(90);

      if (result.type === 'error') {
        throw new Error(result.message || '处理失败');
      }

      setResult(
        result.pixelColors || [],
        result.usedColors || [],
        result.totalPixels || 0
      );

      worker.terminate();
      workerRef.current = null;
    } catch (err) {
      alert(`生成失败: ${err instanceof Error ? err.message : '未知错误'}`);
      setGenerating(false);
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    }
  }, [uploadedImage, params, selectedBrand, setGenerating, setProgress, setResult]);

  return { generatePattern };
}
