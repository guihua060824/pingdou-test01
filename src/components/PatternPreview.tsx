/**
 * 图纸预览组件
 * 交互式 Canvas，支持缩放、拖拽平移、局部放大镜、适应容器
 */

import { useRef, useEffect, useState, useCallback } from 'react';
import { usePatternStore } from '../stores/patternStore';
import { hexToRgb } from '../utils/color-science';

export function PatternPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const magnifierRef = useRef<HTMLCanvasElement>(null);
  const pixelColors = usePatternStore((s) => s.pixelColors);
  const params = usePatternStore((s) => s.params);
  const isGenerating = usePatternStore((s) => s.isGenerating);
  const progress = usePatternStore((s) => s.progress);
  const uploadedImage = usePatternStore((s) => s.uploadedImage);

  const [scale, setScale] = useState(1);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; color: any } | null>(null);
  const [magPos, setMagPos] = useState<{ x: number; y: number; sx: number; sy: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef({ startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  // 适应容器
  const fitToContainer = useCallback(() => {
    const cont = containerRef.current;
    if (!cont || !pixelColors) return;
    const pad = 32;
    const availW = cont.clientWidth - pad;
    const availH = cont.clientHeight - pad;
    const baseCell = 12;
    const scaleW = availW / (params.width * baseCell);
    const scaleH = availH / (params.height * baseCell);
    const fitScale = Math.max(0.25, Math.min(4, Math.floor(Math.min(scaleW, scaleH) * 4) / 4));
    setScale(fitScale);
  }, [pixelColors, params]);

  const cellSize = Math.max(4, Math.floor(scale * 12));

  /** 绘制图纸 */
  const drawPattern = useCallback(() => {
    if (!canvasRef.current || !pixelColors) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cs = Math.max(4, Math.floor(scale * 12));
    const w = params.width * cs;
    const h = params.height * cs;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    // 背景（透明时不绘制）
    if (params.backgroundColor && params.backgroundColor !== 'transparent') {
      const bgRgb = hexToRgb(params.backgroundColor);
      ctx.fillStyle = `rgb(${bgRgb.r},${bgRgb.g},${bgRgb.b})`;
      ctx.fillRect(0, 0, w, h);
    }

    for (const pixel of pixelColors) {
      const px = pixel.x * cs;
      const py = pixel.y * cs;
      const rgb = hexToRgb(pixel.color.hex);
      ctx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
      ctx.fillRect(px, py, cs, cs);
      if (params.showLabel && cs >= 14) {
        ctx.fillStyle = getContrastColor(rgb);
        ctx.font = `${Math.max(6, cs * 0.28)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pixel.color.code, px + cs / 2, py + cs / 2);
      }
    }

    if (params.showGrid && cs >= 6) {
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 0.5;
      for (let x = 0; x <= params.width; x++) {
        ctx.beginPath(); ctx.moveTo(x * cs, 0); ctx.lineTo(x * cs, h); ctx.stroke();
      }
      for (let y = 0; y <= params.height; y++) {
        ctx.beginPath(); ctx.moveTo(0, y * cs); ctx.lineTo(w, y * cs); ctx.stroke();
      }
    }
  }, [pixelColors, params, scale]);

  useEffect(() => { drawPattern(); }, [drawPattern]);

  function getContrastColor(rgb: { r: number; g: number; b: number }): string {
    return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255 > 0.5 ? '#000000' : '#FFFFFF';
  }

  /** 绘制放大镜 */
  const drawMagnifier = useCallback(() => {
    if (!magPos || !pixelColors || !magnifierRef.current) return;
    const canvas = magnifierRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const magSize = 7;
    const mgCell = 16;
    const mgW = magSize * mgCell;
    const mgH = magSize * mgCell;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = mgW * dpr;
    canvas.height = mgH * dpr;
    canvas.style.width = `${mgW}px`;
    canvas.style.height = `${mgH}px`;
    ctx.scale(dpr, dpr);

    const cx = magPos.sx, cy = magPos.sy;
    const half = Math.floor(magSize / 2);

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, mgW, mgH);

    for (let dy = -half; dy <= half; dy++) {
      for (let dx = -half; dx <= half; dx++) {
        const px = cx + dx, py = cy + dy;
        if (px < 0 || px >= params.width || py < 0 || py >= params.height) continue;
        const pixel = pixelColors.find((p) => p.x === px && p.y === py);
        if (!pixel) continue;
        const x = (dx + half) * mgCell, y = (dy + half) * mgCell;
        const rgb = hexToRgb(pixel.color.hex);
        ctx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
        ctx.fillRect(x, y, mgCell, mgCell);
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x, y, mgCell, mgCell);
        const isLight = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255 > 0.5;
        ctx.fillStyle = isLight ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,255,0.9)';
        ctx.font = `${Math.min(8, mgCell * 0.5)}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pixel.color.code, x + mgCell / 2, y + mgCell / 2);
      }
    }

    const cx2 = half * mgCell, cy2 = half * mgCell;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx2, cy2, mgCell, mgCell);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, mgW, mgH);
  }, [magPos, pixelColors, params.width, params.height]);

  useEffect(() => { drawMagnifier(); }, [drawMagnifier]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    setIsDragging(true);
    setMagPos(null);
    dragRef.current.startX = e.pageX - containerRef.current.offsetLeft;
    dragRef.current.startY = e.pageY - containerRef.current.offsetTop;
    dragRef.current.scrollLeft = containerRef.current.scrollLeft;
    dragRef.current.scrollTop = containerRef.current.scrollTop;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const cont = containerRef.current;
    if (!cont) return;

    if (isDragging) {
      const x = e.pageX - cont.offsetLeft;
      const y = e.pageY - cont.offsetTop;
      cont.scrollLeft = dragRef.current.scrollLeft - (x - dragRef.current.startX);
      cont.scrollTop = dragRef.current.scrollTop - (y - dragRef.current.startY);
      return;
    }

    if (!pixelColors || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const px = Math.floor(mx / cellSize);
    const py = Math.floor(my / cellSize);

    if (px >= 0 && px < params.width && py >= 0 && py < params.height) {
      setMagPos({ x: e.clientX, y: e.clientY, sx: px, sy: py });
      const pixel = pixelColors.find((p) => p.x === px && p.y === py);
      if (pixel) setTooltip({ x: e.clientX, y: e.clientY, color: pixel.color });
    } else {
      setMagPos(null);
      setTooltip(null);
    }
  };

  const handleMouseUp = () => setIsDragging(false);

  return (
    <div className="flex flex-col h-full">
      {/* 工具栏 */}
      <div className="flex items-center gap-1.5 mb-2">
        <button onClick={() => setScale((s) => Math.max(0.25, s - 0.25))}
          className="px-2 py-1 text-xs border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors" title="缩小">−</button>
        <span className="text-xs text-gray-500 w-10 text-center font-mono">{Math.round(scale * 100)}%</span>
        <button onClick={() => setScale((s) => Math.min(4, s + 0.25))}
          className="px-2 py-1 text-xs border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors" title="放大">+</button>
        <button onClick={fitToContainer}
          className="px-2 py-1 text-xs border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors" title="适应容器">适应</button>
        <button onClick={() => setScale(1)}
          className="px-2 py-1 text-xs border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors" title="重置为100%">1:1</button>
        {pixelColors && (
          <span className="text-[10px] text-gray-400 ml-auto">拖拽平移 · 滚轮缩放</span>
        )}
      </div>

      <div ref={containerRef}
        className={`flex-1 overflow-auto bg-[#f0ece6] rounded-lg relative ${pixelColors ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => { setIsDragging(false); setMagPos(null); setTooltip(null); }}
        onWheel={(e) => {
          if (e.deltaY < 0) setScale((s) => Math.min(4, s + 0.25));
          else setScale((s) => Math.max(0.25, s - 0.25));
        }}
      >
        {isGenerating && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
            <div className="text-center">
              <div className="w-48 h-2 bg-gray-200 rounded-full overflow-hidden mb-2">
                <div className="h-full bg-indigo-600 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-sm text-gray-500">正在生成图纸... {progress}%</p>
            </div>
          </div>
        )}

        {!pixelColors && !isGenerating && (
          <div className="h-full flex items-center justify-center">
            <div className="text-center text-gray-400">
              <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {uploadedImage ? <p className="text-sm">上传图片后点击「生成图纸」</p> : <p className="text-sm">请先上传图片</p>}
            </div>
          </div>
        )}

        {pixelColors && !isGenerating && (
          <div className="flex justify-center p-4">
            <canvas ref={canvasRef} className="border border-gray-200 shadow-sm rounded-sm" />
          </div>
        )}

        {/* 放大镜 */}
        {magPos && pixelColors && !isDragging && (
          <div className="fixed z-50 pointer-events-none" style={{
            left: Math.max(10, Math.min(magPos.x - 56, window.innerWidth - 130)),
            top: Math.max(10, magPos.y - 130),
          }}>
            <div className="text-[10px] text-gray-400 mb-0.5 ml-0.5 font-mono">({magPos.sx}, {magPos.sy})</div>
            <canvas ref={magnifierRef} className="border border-gray-500/50 rounded shadow-xl" />
          </div>
        )}

        {tooltip && (
          <div className="fixed z-50 px-3 py-2 bg-gray-900/90 text-white text-xs rounded-lg shadow-lg pointer-events-none backdrop-blur"
            style={{
              left: Math.min(tooltip.x + 12, window.innerWidth - 160),
              top: Math.min(tooltip.y + 12, window.innerHeight - 80),
            }}
          >
            <p className="font-mono font-bold">{tooltip.color.code}</p>
            <p className="text-gray-300">{tooltip.color.name_cn ?? tooltip.color.code}</p>
            <p className="text-gray-400 text-[10px]">{tooltip.color.hex}</p>
          </div>
        )}
      </div>
    </div>
  );
}
