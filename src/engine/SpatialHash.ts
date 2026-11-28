export interface SpatialItem {
  id: number;
  x: number;
  y: number;
}

/**
 * Uniform-grid spatial hash preventing O(N^2) food and neighbor searches.
 */
export class SpatialHash<T extends SpatialItem> {
  private cellSize: number;
  private buckets: Map<number, T[]> = new Map();

  constructor(cellSize: number = 110) {
    this.cellSize = cellSize;
  }

  private hashCoords(cx: number, cy: number): number {
    // Fast integer hash for bounded tank coordinates
    return ((cx + 512) << 12) ^ (cy + 512);
  }

  public clear(): void {
    this.buckets.clear();
  }

  public insert(item: T): void {
    const cx = Math.floor(item.x / this.cellSize);
    const cy = Math.floor(item.y / this.cellSize);
    const key = this.hashCoords(cx, cy);
    let list = this.buckets.get(key);
    if (!list) {
      list = [];
      this.buckets.set(key, list);
    }
    list.push(item);
  }

  public queryRadius(x: number, y: number, radius: number, out: T[] = []): T[] {
    out.length = 0;
    const minX = Math.floor((x - radius) / this.cellSize);
    const maxX = Math.floor((x + radius) / this.cellSize);
    const minY = Math.floor((y - radius) / this.cellSize);
    const maxY = Math.floor((y + radius) / this.cellSize);
    const rSq = radius * radius;

    for (let cx = minX; cx <= maxX; cx++) {
      for (let cy = minY; cy <= maxY; cy++) {
        const list = this.buckets.get(this.hashCoords(cx, cy));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const dx = item.x - x;
          const dy = item.y - y;
          if (dx * dx + dy * dy <= rSq) {
            out.push(item);
          }
        }
      }
    }
    return out;
  }
}
