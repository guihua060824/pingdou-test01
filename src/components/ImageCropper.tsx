/**
 * 图片裁剪组件
 * 模态框形式，用户拖拽选择区域后裁剪
 */

import { useRef, useState, useCallback, useEffect } from 'react';

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ImageCropperProps {
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
  onConfirm: (croppedDataUrl: string, x: number, y: number, w: number, h: number) => void;
  onCancel: () => void;
}

export function ImageCropper({ imageUrl, imageWidth, imageHeight, onConfirm, onCancel }: ImageCropperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragEnd, setDragEnd] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [displayScale, setDisplayScale] = useState(1);

  // 计算显示缩放比例
  useEffect(() => {
    const img = imgRef.current;
    const container = containerRef.current;
    if (!img || !container) return;

    const onLoad = () => {
      const maxW = Math.min(container.clientWidth - 40, 800);
      const maxH = Math.min(container.clientHeight - 100, 600);
      const scaleX = maxW / imageWidth;
      const scaleY = maxH / imageHeight;
      setDisplayScale(Math.min(scaleX, scaleY, 1)); // 不放大超过原图
    };

    if (img.complete) onLoad();
    else img.onload = onLoad;
  }, [imageWidth, imageHeight]);

  // 当前选区
  const cropRect: CropRect | null = dragStart && dragEnd ? {
    x: Math.min(dragStart.x, dragEnd.x),
    y: Math.min(dragStart.y, dragEnd.y),
    w: Math.abs(dragEnd.x - dragStart.x),
    h: Math.abs(dragEnd.y - dragStart.y),
  } : null;

  // 鼠标事件
  const handleMouseDown = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setDragStart({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setDragEnd(null);
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragStart) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setDragEnd({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // 确认裁剪
  const handleConfirm = useCallback(() => {
    if (!cropRect || cropRect.w < 5 || cropRect.h < 5) return;

    const scale = displayScale;
    const sx = Math.round(cropRect.x / scale);
    const sy = Math.round(cropRect.y / scale);
    const sw = Math.round(cropRect.w / scale);
    const sh = Math.round(cropRect.h / scale);

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const dataUrl = canvas.toDataURL('image/png');
      onConfirm(dataUrl, sx, sy, sw, sh);
    };
    img.src = imageUrl;
  }, [cropRect, displayScale, imageUrl, onConfirm]);

  const selW = cropRect ? Math.round(cropRect.w / displayScale) : 0;
  const selH = cropRect ? Math.round(cropRect.h / displayScale) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-2xl w-[90vw] max-w-4xl max-h-[90vh] flex flex-col">
        {/* 头部 */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <h2 className="text-sm font-medium text-gray-800">裁剪图片</h2>
          <div className="flex items-center gap-2">
            {cropRect && cropRect.w >= 5 && cropRect.h >= 5 && (
              <span className="text-xs text-gray-500">
                选区：{selW} × {selH}px
              </span>
            )}
            <button
              onClick={onCancel}
              className="px-3 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded"
            >
              取消
            </button>
            <button
              onClick={handleConfirm}
              disabled={!cropRect || cropRect.w < 5 || cropRect.h < 5}
              className="px-4 py-1 text-xs text-white bg-indigo-600 hover:bg-indigo-700 rounded disabled:opacity-40 disabled:cursor-not-allowed"
            >
              确认裁剪
            </button>
          </div>
        </div>

        {/* 图片区域 */}
        <div
          ref={containerRef}
          className="flex-1 overflow-auto p-4 flex items-start justify-center relative cursor-crosshair select-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div className="relative inline-block" style={{ transform: `scale(${displayScale})`, transformOrigin: 'top left' }}>
            <img
              ref={imgRef}
              src={imageUrl}
              alt="裁剪原图"
              className="max-w-none block"
              draggable={false}
            />

            {/* 选区覆盖层 */}
            {cropRect && cropRect.w > 0 && cropRect.h > 0 && (
              <>
                {/* 半透明遮罩 */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'rgba(0,0,0,0.3)',
                    clipPath: `polygon(
                      0% 0%,
                      100% 0%,
                      100% 100%,
                      0% 100%,
                      0% 0%,
                      ${cropRect.x / displayScale}px ${cropRect.y / displayScale}px,
                      ${cropRect.x / displayScale}px ${(cropRect.y + cropRect.h) / displayScale}px,
                      ${(cropRect.x + cropRect.w) / displayScale}px ${(cropRect.y + cropRect.h) / displayScale}px,
                      ${(cropRect.x + cropRect.w) / displayScale}px ${cropRect.y / displayScale}px,
                      ${cropRect.x / displayScale}px ${cropRect.y / displayScale}px
                    )`,
                  }}
                />
                {/* 选区边框 */}
                <div
                  className="absolute border-2 border-indigo-400 pointer-events-none"
                  style={{
                    left: cropRect.x / displayScale,
                    top: cropRect.y / displayScale,
                    width: cropRect.w / displayScale,
                    height: cropRect.h / displayScale,
                  }}
                />
              </>
            )}
          </div>

          {/* 提示文字 */}
          {!isDragging && !cropRect && (
            <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-xs text-gray-400 bg-white/80 px-3 py-1 rounded-full">
              在图片上拖拽选择要保留的区域
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
