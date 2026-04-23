import { Point } from '../types';

export function computeConvexHull(pts: Point[]): Point[] {
  if (pts.length < 3) return [...pts];
  
  const sorted = [...pts].sort((a, b) => a.y - b.y || a.x - b.x);
  const bot = sorted[0];
  
  const rest = sorted.slice(1).sort((a, b) => {
    const angleA = Math.atan2(a.y - bot.y, a.x - bot.x);
    const angleB = Math.atan2(b.y - bot.y, b.x - bot.x);
    if (Math.abs(angleA - angleB) > 1e-9) return angleA - angleB;
    const distA = Math.pow(a.x - bot.x, 2) + Math.pow(a.y - bot.y, 2);
    const distB = Math.pow(b.x - bot.x, 2) + Math.pow(b.y - bot.y, 2);
    return distA - distB;
  });

  const h: Point[] = [bot];
  const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  for (const p of rest) {
    while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop();
    h.push(p);
  }
  return h;
}

export function computeRadialHull(pts: Point[], numSectors: number): Point[] {
  if (pts.length < 3) return computeConvexHull(pts);
  
  let cx = 0, cy = 0;
  pts.forEach(p => { cx += p.x; cy += p.y; });
  cx /= pts.length;
  cy /= pts.length;

  const sectors: (Point | null)[] = new Array(numSectors).fill(null);
  const sectorDist: number[] = new Array(numSectors).fill(0);
  const TWO_PI = Math.PI * 2;

  pts.forEach(p => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    let angle = Math.atan2(dy, dx);
    if (angle < 0) angle += TWO_PI;
    let sIdx = Math.floor((angle / TWO_PI) * numSectors);
    if (sIdx >= numSectors) sIdx = numSectors - 1;
    const dist = dx * dx + dy * dy;
    if (dist > sectorDist[sIdx]) {
      sectorDist[sIdx] = dist;
      sectors[sIdx] = { x: p.x, y: p.y };
    }
  });

  const filledIdx: number[] = [];
  sectors.forEach((s, i) => { if (s !== null) filledIdx.push(i); });
  
  if (filledIdx.length === 0) return computeConvexHull(pts);

  for (let s = 0; s < numSectors; s++) {
    if (sectors[s] === null) {
      let bestF = filledIdx[0];
      let bestDiff = numSectors + 1;
      filledIdx.forEach(f => {
        let diff = Math.abs(f - s);
        if (diff > numSectors / 2) diff = numSectors - diff;
        if (diff < bestDiff) {
          bestDiff = diff;
          bestF = f;
        }
      });
      sectors[s] = { ...sectors[bestF]! };
    }
  }

  return sectors as Point[];
}

export function polygonArea(pts: Point[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i].x * pts[j].y;
    area -= pts[j].x * pts[i].y;
  }
  return Math.abs(area) / 2;
}

export function polygonCentroid(pts: Point[]): Point {
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    const factor = (pts[i].x * pts[j].y - pts[j].x * pts[i].y);
    area += factor;
    cx += (pts[i].x + pts[j].x) * factor;
    cy += (pts[i].y + pts[j].y) * factor;
  }
  area /= 2;
  if (Math.abs(area) < 1e-9) {
      const xs = pts.map(p => p.x);
      const ys = pts.map(p => p.y);
      return {
          x: (Math.min(...xs) + Math.max(...xs)) / 2,
          y: (Math.min(...ys) + Math.max(...ys)) / 2
      };
  }
  return { x: cx / (6 * area), y: cy / (6 * area) };
}
