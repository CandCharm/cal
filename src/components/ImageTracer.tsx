import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Upload, Image as ImageIcon, Sliders } from 'lucide-react';
import { Point } from '../types';
import { getBgColor, detectEdges } from '../utils/image';
import { computeConvexHull, computeRadialHull, polygonCentroid } from '../utils/geometry';

interface ImageTracerProps {
  onHullDetected: (polygon: Point[], rect: { width: number, height: number }) => void;
}

export const ImageTracer: React.FC<ImageTracerProps> = ({ onHullDetected }) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [threshold, setThreshold] = useState(40);
  const [hullFit, setHullFit] = useState(0); // 0 = convex, >0 = tight
  const [allPoints, setAllPoints] = useState<Point[]>([]);
  const [hull, setHull] = useState<Point[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement>(null);

  const processImage = useCallback((img: HTMLImageElement) => {
    const canvas = hiddenCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxD = 600;
    const sc = Math.min(maxD / img.naturalWidth, maxD / img.naturalHeight, 1);
    canvas.width = Math.round(img.naturalWidth * sc);
    canvas.height = Math.round(img.naturalHeight * sc);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const bgColor = getBgColor(imageData.data, canvas.width, canvas.height);
    const edges = detectEdges(imageData.data, canvas.width, canvas.height, bgColor, threshold);
    setAllPoints(edges);
  }, [threshold]);

  useEffect(() => {
    if (image) {
      processImage(image);
    }
  }, [image, processImage]);

  useEffect(() => {
    if (allPoints.length < 3) return;

    let detectedHull: Point[];
    if (hullFit === 0) {
      detectedHull = computeConvexHull(allPoints);
    } else {
      detectedHull = computeRadialHull(allPoints, Math.round(8 + (hullFit / 100) * 112));
    }
    setHull(detectedHull);

    // Normalize and send to parent
    const xs = detectedHull.map(p => p.x);
    const ys = detectedHull.map(p => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const w = maxX - minX;
    const h = maxY - minY;
    
    const centroid = polygonCentroid(detectedHull);
    const normalized = detectedHull.map(p => ({
      x: (p.x - centroid.x) / Math.max(w, h),
      y: (p.y - centroid.y) / Math.max(w, h)
    }));

    onHullDetected(normalized, { width: w, height: h });
  }, [allPoints, hullFit, onHullDetected]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw image
    const sc = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const iw = image.naturalWidth * sc;
    const ih = image.naturalHeight * sc;
    const ox = (canvas.width - iw) / 2;
    const oy = (canvas.height - ih) / 2;
    ctx.drawImage(image, ox, oy, iw, ih);

    // Draw hull
    if (hull.length > 2) {
      ctx.beginPath();
      ctx.moveTo(ox + hull[0].x * iw, oy + hull[0].y * ih);
      for (let i = 1; i < hull.length; i++) {
        ctx.lineTo(ox + hull[i].x * iw, oy + hull[i].y * ih);
      }
      ctx.closePath();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(37, 99, 235, 0.2)';
      ctx.fill();
    }
  }, [image, hull]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => setImage(img);
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="relative border-2 border-dashed border-slate-300 rounded-xl p-6 text-center bg-white hover:border-indigo-400 transition-all group">
        <input
          type="file"
          className="absolute inset-0 opacity-0 cursor-pointer"
          onChange={onFileChange}
          accept="image/*"
        />
        <Upload className="mx-auto h-8 w-8 text-slate-400 mb-2 group-hover:text-indigo-500 transition-colors" />
        <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
          Upload Design
        </p>
        <p className="text-[9px] text-slate-400 mt-0.5 tracking-widest uppercase">
          JPG, PNG, WEBP
        </p>
      </div>

      {image && (
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Trace Threshold</label>
                <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{threshold}</span>
              </div>
              <input
                type="range"
                min="5"
                max="150"
                value={threshold}
                onChange={(e) => setThreshold(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Path Smoothing</label>
                <span className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{hullFit === 0 ? 'Convex' : hullFit}</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={hullFit}
                onChange={(e) => setHullFit(parseInt(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
              />
            </div>
          </div>

          <div className="relative aspect-square bg-white rounded-lg overflow-hidden flex items-center justify-center border border-slate-200 shadow-inner">
             <canvas ref={canvasRef} width={400} height={400} className="max-w-full max-h-full" />
             <canvas ref={hiddenCanvasRef} className="hidden" />
          </div>
        </div>
      )}
    </div>
  );
};
