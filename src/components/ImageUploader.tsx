/**
 * 图片上传组件
 * 支持拖拽、点击上传、裁剪
 */

import { useCallback, useRef, useState } from 'react';
import { usePatternStore } from '../stores/patternStore';
import { ImageCropper } from './ImageCropper';

function calcRecommendedCanvas(imgW: number, imgH: number): { width: number; height: number } {
  const maxDim = 200;
  const targetShort = 29;
  const ratio = imgW / imgH;
  let w: number, h: number;
  if (ratio >= 1) {
    w = targetShort;
    h = Math.max(8, Math.round(targetShort / ratio));
  } else {
    h = targetShort;
    w = Math.max(8, Math.round(targetShort * ratio));
  }
  if (w > maxDim || h > maxDim) {
    const scale = Math.min(maxDim / w, maxDim / h);
    w = Math.round(w * scale);
    h = Math.round(h * scale);
  }
  return { width: Math.max(8, Math.min(maxDim, w)), height: Math.max(8, Math.min(maxDim, h)) };
}

export function ImageUploader() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showCropper, setShowCropper] = useState(false);

  const setImage = usePatternStore((s) => s.setImage);
  const updateParams = usePatternStore((s) => s.updateParams);
  const setCroppedImage = usePatternStore((s) => s.setCroppedImage);
  const uploadedImage = usePatternStore((s) => s.uploadedImage);
  const clearImage = usePatternStore((s) => s.clearImage);
  const imageWidth = usePatternStore((s) => s.imageWidth);
  const imageHeight = usePatternStore((s) => s.imageHeight);
  const cropInfo = usePatternStore((s) => s.cropInfo);

  const handleFile = useCallback((file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      alert('请上传 JPG、PNG、WEBP 或 GIF 格式的图片');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        setImage(dataUrl, file, w, h);
        const recommended = calcRecommendedCanvas(w, h);
        updateParams({ width: recommended.width, height: recommended.height });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, [setImage, updateParams]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback(() => { setIsDragging(false); }, []);
  const handleClick = () => { fileInputRef.current?.click(); };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  // 裁剪确认
  const handleCropConfirm = useCallback((dataUrl: string, x: number, y: number, w: number, h: number) => {
    setCroppedImage(dataUrl, x, y, w, h);
    const recommended = calcRecommendedCanvas(w, h);
    updateParams({ width: recommended.width, height: recommended.height });
    setShowCropper(false);
  }, [setCroppedImage, updateParams]);

  if (uploadedImage) {
    return (
      <>
        <div className="p-3 bg-white rounded-lg border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="relative w-20 h-20 flex-shrink-0 rounded overflow-hidden border border-gray-200 bg-gray-50">
              <img src={uploadedImage} alt="原图" className="w-full h-full object-contain" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-700 font-medium truncate">
                {usePatternStore.getState().imageFile?.name || '图片'}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                原图 {imageWidth}×{imageHeight} px{cropInfo && `（已裁剪）`}
              </p>
              <div className="flex gap-1 mt-1.5">
                <button
                  onClick={() => setShowCropper(true)}
                  className="px-2 py-0.5 text-xs text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-200"
                >
                  裁剪
                </button>
                <button
                  onClick={clearImage}
                  className="px-2 py-0.5 text-xs text-red-500 hover:bg-red-50 rounded border border-red-200"
                >
                  移除
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 裁剪弹窗 */}
        {showCropper && (
          <ImageCropper
            imageUrl={cropInfo ? (usePatternStore.getState().originalImage || uploadedImage) : uploadedImage}
            imageWidth={cropInfo ? imageWidth : imageWidth}
            imageHeight={cropInfo ? imageHeight : imageHeight}
            onConfirm={handleCropConfirm}
            onCancel={() => setShowCropper(false)}
          />
        )}
      </>
    );
  }

  return (
    <div
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`p-5 border-2 border-dashed rounded-lg cursor-pointer text-center transition-colors ${
        isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 hover:border-indigo-400 hover:bg-gray-50'
      }`}
    >
      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handleInputChange} />
      <div className="flex flex-col items-center gap-1.5">
        <svg className="w-7 h-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <p className="text-xs text-gray-600">{isDragging ? '松开上传' : '点击或拖拽上传图片'}</p>
        <p className="text-xs text-gray-400">JPG / PNG / WEBP / GIF，最大 10MB</p>
      </div>
    </div>
  );
}
