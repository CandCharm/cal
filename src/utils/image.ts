import { Point } from '../types';

export function getBgColor(data: Uint8ClampedArray, width: number, height: number): [number, number, number] {
  const corners = [
    [0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1],
    [Math.floor(width / 2), 0], [0, Math.floor(height / 2)]
  ];
  let r = 0, g = 0, b = 0;
  corners.forEach(([cx, cy]) => {
    const idx = (cy * width + cx) * 4;
    r += data[idx];
    g += data[idx + 1];
    b += data[idx + 2];
  });
  return [r / corners.length, g / corners.length, b / corners.length];
}

export function detectEdges(data: Uint8ClampedArray, width: number, height: number, bgColor: [number, number, number], threshold: number): Point[] {
  const points: Point[] = [];
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const idx = (y * width + x) * 4;
      const dr = data[idx] - bgColor[0];
      const dg = data[idx + 1] - bgColor[1];
      const db = data[idx + 2] - bgColor[2];
      if (Math.sqrt(dr * dr + dg * dg + db * db) > threshold) {
        points.push({ x: x / width, y: y / height });
      }
    }
  }
  return points;
}
