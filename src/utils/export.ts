/**
 * 导出功能模块
 * 支持导出选项（分辨率、标注、网格、图例）
 */

import type { PixelInfo, UsedColorInfo, PatternParams } from '../stores/patternStore';
import type { ExportOptions } from './export-types';
import { jsPDF } from 'jspdf';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace(/^#/, '');
  const num = parseInt(h, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function getContrastColor(rgb: { r: number; g: number; b: number }): string {
  return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255 > 0.5 ? '#000000' : '#FFFFFF';
}

export function exportPng(
  pixelColors: PixelInfo[],
  params: PatternParams,
  usedColors: UsedColorInfo[],
  opts: ExportOptions,
): void {
  const cellSize = opts.cellSize;
  const legendHeight = opts.showLegend ? 20 + Math.ceil(usedColors.length / 6) * 22 : 0;
  const w = params.width * cellSize;
  const h = params.height * cellSize + legendHeight;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  const labelFontSize = Math.max(6, Math.min(11, cellSize * 0.45));
  ctx.font = `${labelFontSize}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const pixel of pixelColors) {
    const px = pixel.x * cellSize;
    const py = pixel.y * cellSize;
    ctx.fillStyle = pixel.color.hex;
    ctx.fillRect(px, py, cellSize, cellSize);

    if (opts.showGrid) {
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(px, py, cellSize, cellSize);
    }

    if (opts.showLabels) {
      const rgb = hexToRgb(pixel.color.hex);
      ctx.fillStyle = getContrastColor(rgb);
      ctx.fillText(pixel.color.code, px + cellSize / 2, py + cellSize / 2);
    }
  }

  if (opts.showLegend && usedColors.length > 0) {
    const legendY = params.height * cellSize + 10;
    ctx.fillStyle = '#333';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('使用颜色清单：', 4, legendY);

    const startLegendY = legendY + 18;
    usedColors.sort((a, b) => b.count - a.count);
    const cols = Math.min(6, usedColors.length);
    for (let i = 0; i < usedColors.length; i++) {
      const colIdx = i % cols;
      const rowIdx = Math.floor(i / cols);
      const sx = 4 + colIdx * (w / cols);
      const sy = startLegendY + rowIdx * 20;

      ctx.fillStyle = usedColors[i].color.hex;
      ctx.fillRect(sx, sy, 14, 14);
      ctx.strokeStyle = '#ccc';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(sx, sy, 14, 14);

      ctx.fillStyle = '#333';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `${usedColors[i].color.code} (${usedColors[i].count})`,
        sx + 18,
        sy + 7,
      );
    }
  }

  const link = document.createElement('a');
  link.download = '拼豆图纸.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function exportPdf(
  pixelColors: PixelInfo[],
  params: PatternParams,
  usedColors: UsedColorInfo[],
  brandName: string,
  opts: ExportOptions,
): void {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageW = 210;
  const pageH = 297;
  const margin = 15;

  const maxDrawW = pageW - margin * 2;
  const maxDrawH = pageH - margin * 2 - 12;

  const cellSizeMm = Math.min(maxDrawW / params.width, maxDrawH / params.height);
  const drawW = cellSizeMm * params.width;
  const drawH = cellSizeMm * params.height;
  const startX = margin + (maxDrawW - drawW) / 2;
  const startY = margin + 6;

  doc.setFontSize(9);
  doc.text(`${brandName} 拼豆图纸 — ${params.width}×${params.height} (${params.width * params.height}颗)`, margin, 6);

  for (const pixel of pixelColors) {
    const rgb = hexToRgb(pixel.color.hex);
    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    const x = startX + pixel.x * cellSizeMm;
    const y = startY + pixel.y * cellSizeMm;
    doc.rect(x, y, cellSizeMm, cellSizeMm, 'F');

    if (opts.showLabels && cellSizeMm >= 1.5) {
      const isLight = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255 > 0.5;
      doc.setTextColor(isLight ? 0 : 255, isLight ? 0 : 255, isLight ? 0 : 255);
      doc.setFontSize(Math.max(1.2, cellSizeMm * 0.22));
      doc.text(pixel.color.code, x + cellSizeMm / 2, y + cellSizeMm / 2, { align: 'center', baseline: 'middle' });
    }
  }

  if (opts.showGrid) {
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.1);
    for (let x = 0; x <= params.width; x++) {
      doc.line(startX + x * cellSizeMm, startY, startX + x * cellSizeMm, startY + drawH);
    }
    for (let y = 0; y <= params.height; y++) {
      doc.line(startX, startY + y * cellSizeMm, startX + drawW, startY + y * cellSizeMm);
    }
  }

  if (opts.showLegend && usedColors.length > 0) {
    doc.addPage();
    doc.setFontSize(14);
    doc.text('色卡图例', margin, 15);

    usedColors.sort((a, b) => b.count - a.count);
    for (let i = 0; i < usedColors.length; i++) {
      const col = usedColors[i];
      const ci = i % 3;
      const ri = Math.floor(i / 3);
      const xPos = margin + ci * ((pageW - margin * 2) / 3);
      const yPos = 25 + ri * 7;
      const rgb = hexToRgb(col.color.hex);
      doc.setFillColor(rgb.r, rgb.g, rgb.b);
      doc.rect(xPos, yPos, 5, 5, 'F');
      doc.setDrawColor(180, 180, 180);
      doc.rect(xPos, yPos, 5, 5, 'S');
      doc.setTextColor(50, 50, 50);
      doc.setFontSize(8);
      doc.text(`${col.color.code} — ${col.count}颗`, xPos + 7, yPos + 4);

      if (ri > 0 && ri % 36 === 0 && i < usedColors.length - 1) {
        doc.addPage();
        doc.setFontSize(14);
        doc.text('色卡图例（续）', margin, 15);
      }
    }
    doc.setFontSize(10);
    doc.text(`总计：${usedColors.reduce((s, c) => s + c.count, 0)} 颗，${usedColors.length} 种颜色`, margin, pageH - margin);
  }

  doc.save('拼豆图纸.pdf');
}

export function exportCsv(pixelColors: PixelInfo[]): void {
  const header = 'x,y,色号,HEX\n';
  const rows = pixelColors.map((p) =>
    `${p.x},${p.y},${p.color.code},${p.color.hex}`
  ).join('\n');
  const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.download = '拼豆图纸.csv';
  link.href = URL.createObjectURL(blob);
  link.click();
  URL.revokeObjectURL(link.href);
}
