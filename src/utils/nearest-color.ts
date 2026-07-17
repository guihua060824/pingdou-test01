/**
 * KD-Tree 实现：在品牌色卡中快速找到最接近的颜色
 * 用于加速 CIEDE2000 最近邻搜索
 */

import type { BeadColor } from '../data/brands';
import type { LabColor } from './color-science';
import { hexToRgb, rgbToLab, ciede2000 } from './color-science';

/** KD-Tree 节点 */
interface KdNode {
  color: BeadColor;
  lab: LabColor;
  left: KdNode | null;
  right: KdNode | null;
  splitAxis: number;
}

export class ColorKdTree {
  private root: KdNode | null = null;
  private allColors: BeadColor[] = [];

  /**
   * 从色卡数据构建 KD-Tree
   */
  build(colors: BeadColor[]): void {
    this.allColors = colors;
    if (colors.length === 0) return;

    // 缓存 Lab 值
    const items = colors.map((c) => ({
      color: c,
      lab: rgbToLab(hexToRgb(c.hex)),
    }));

    this.root = this.buildTree(items, 0);
  }

  private buildTree(items: { color: BeadColor; lab: LabColor }[], depth: number): KdNode | null {
    if (items.length === 0) return null;

    // 按深度轮换分割轴 (0: L, 1: a, 2: b)
    const axis = depth % 3;
    items.sort((a, b) => {
      const va = axis === 0 ? a.lab.l : axis === 1 ? a.lab.a : a.lab.b;
      const vb = axis === 0 ? b.lab.l : axis === 1 ? b.lab.a : b.lab.b;
      return va - vb;
    });

    const mid = Math.floor(items.length / 2);
    return {
      color: items[mid].color,
      lab: items[mid].lab,
      left: this.buildTree(items.slice(0, mid), depth + 1),
      right: this.buildTree(items.slice(mid + 1), depth + 1),
      splitAxis: axis,
    };
  }

  /**
   * 找到最接近目标颜色的品牌色号
   * @param targetHex 目标颜色的 HEX 值
   * @returns 最匹配的品牌颜色
   */
  findNearest(targetHex: string): BeadColor {
    if (!this.root || this.allColors.length === 0) {
      return { code: 'N/A', name_en: 'Unknown', name_cn: '未知', hex: targetHex };
    }

    const targetLab = rgbToLab(hexToRgb(targetHex));
    let bestNode = this.root;
    let bestDist = Infinity;

    this.search(this.root, targetLab, 0);

    function search(node: KdNode | null, target: LabColor, depth: number): void {
      if (!node) return;

      const dist = ciede2000(node.lab, target);
      if (dist < bestDist) {
        bestDist = dist;
        bestNode = node;
      }

      // 判断先搜索哪个子树
      const axis = depth % 3;
      const diff = axis === 0
        ? target.l - node.lab.l
        : axis === 1
          ? target.a - node.lab.a
          : target.b - node.lab.b;

      const [first, second] = diff <= 0
        ? [node.left, node.right]
        : [node.right, node.left];

      search(first, target, depth + 1);

      // 检查是否需要搜索另一侧
      if (diff * diff < bestDist) {
        search(second, target, depth + 1);
      }
    }

    return bestNode.color;
  }
}
