/** 导出参数选项 */
export interface ExportOptions {
  cellSize: number;
  showLabels: boolean;
  showGrid: boolean;
  showLegend: boolean;
  format: 'png' | 'pdf';
}

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  cellSize: 20,
  showLabels: true,
  showGrid: true,
  showLegend: true,
  format: 'png',
};
