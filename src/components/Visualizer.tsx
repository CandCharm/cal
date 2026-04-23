import React, { useRef, useEffect } from 'react';
import { MoldSettings, CalculationResults, Point } from '../types';

interface VisualizerProps {
  settings: MoldSettings;
  results: CalculationResults;
}

export const Visualizer: React.FC<VisualizerProps> = ({ settings, results }) => {
  const topCanvasRef = useRef<HTMLCanvasElement>(null);
  const sideCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const topCv = topCanvasRef.current;
    const sideCv = sideCanvasRef.current;
    if (!topCv || !sideCv) return;

    const topCtx = topCv.getContext('2d');
    const sideCtx = sideCv.getContext('2d');
    if (!topCtx || !sideCtx) return;

    const { moldWidth: mW, moldLength: mL, moldHeight: mH, siliconeVolume } = results;
    const { cavityW: cW, cavityL: cL, cavityH: cH, rows, cols, wallT, baseT, shapeType, customPolygon } = settings;

    // Scale calculation
    const containerW = topCv.parentElement?.clientWidth || 400;
    const paddingX = 60;
    const scale = Math.min((containerW - paddingX) / mW, 250 / mL, 120 / mH);

    const dpr = window.devicePixelRatio || 1;
    
    const setupCanvas = (cv: HTMLCanvasElement, w: number, h: number) => {
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      cv.width = w * dpr;
      cv.height = h * dpr;
      const ctx = cv.getContext('2d');
      ctx?.scale(dpr, dpr);
      return ctx;
    };

    const tCtx = setupCanvas(topCv, mW * scale + paddingX, mL * scale + 40);
    const sCtx = setupCanvas(sideCv, mW * scale + paddingX, mH * scale + 40);

    const ox = 10;
    const oy = 10;

    if (tCtx) {
      tCtx.clearRect(0, 0, topCv.width, topCv.height);
      // Draw housing
      tCtx.fillStyle = '#4f46e5';
      tCtx.beginPath();
      const radius = settings.housingType === 'conformal' ? wallT * scale : 0;
      tCtx.roundRect(ox, oy, mW * scale, mL * scale, radius);
      tCtx.fill();
      tCtx.strokeStyle = 'rgba(255,255,255,0.1)';
      tCtx.lineWidth = 1;
      tCtx.stroke();

      // Draw cavities
      tCtx.fillStyle = '#ffffff';
      tCtx.shadowBlur = 5;
      tCtx.shadowColor = 'rgba(0,0,0,0.1)';
      
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = ox + (wallT * scale) + (c * (cW + wallT) * scale);
          const cy = oy + (wallT * scale) + (r * (cL + wallT) * scale);
          
          if (shapeType === 'rectangle') {
            tCtx.fillRect(cx, cy, cW * scale, cL * scale);
          } else if (shapeType === 'cylinder') {
            tCtx.beginPath();
            tCtx.arc(cx + (cW * scale) / 2, cy + (cL * scale) / 2, (cW * scale) / 2, 0, Math.PI * 2);
            tCtx.fill();
          } else if (shapeType === 'custom' && customPolygon) {
            tCtx.save();
            tCtx.translate(cx + (cW * scale) / 2, cy + (cL * scale) / 2);
            tCtx.beginPath();
            customPolygon.forEach((p, i) => {
                if (i === 0) tCtx.moveTo(p.x * cW * scale, p.y * cL * scale);
                else tCtx.lineTo(p.x * cW * scale, p.y * cL * scale);
            });
            tCtx.closePath();
            tCtx.fill();
            tCtx.restore();
          }
        }
      }
      tCtx.shadowBlur = 0;

      // Labels
      tCtx.fillStyle = '#94a3b8';
      tCtx.font = 'bold 9px "JetBrains Mono"';
      tCtx.fillText(`${mW.toFixed(1)}cm`, ox + (mW * scale) / 2 - 10, oy + (mL * scale) + 15);
    }

    if (sCtx) {
      sCtx.clearRect(0, 0, sideCv.width, sideCv.height);
      sCtx.fillStyle = '#4f46e5';
      sCtx.fillRect(ox, oy, mW * scale, mH * scale);

      sCtx.fillStyle = '#ffffff';
      for (let c = 0; c < cols; c++) {
        const cx = ox + (wallT * scale) + (c * (cW + wallT) * scale);
        sCtx.fillRect(cx, oy, cW * scale, cH * scale);
        // Wall dimension line
        sCtx.strokeStyle = 'rgba(255,255,255,0.3)';
        sCtx.lineWidth = 0.5;
        sCtx.beginPath();
        sCtx.moveTo(ox, oy + (cH * scale));
        sCtx.lineTo(ox + mW * scale, oy + (cH * scale));
        sCtx.stroke();
      }

      sCtx.fillStyle = '#94a3b8';
      sCtx.font = 'bold 9px "JetBrains Mono"';
      sCtx.fillText(`${mH.toFixed(1)}cm HEIGHT`, ox + (mW * scale) + 10, oy + (mH * scale) / 2);
      sCtx.fillText(`${baseT}cm BASE`, ox + (mW * scale) + 10, oy + (mH * scale) - (baseT * scale / 2));
    }

  }, [settings, results]);

  return (
    <div className="space-y-8">
      <div>
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-1">Top-Down View</div>
        <div className="bg-white border border-slate-100 rounded-xl p-4 flex justify-center overflow-auto shadow-sm">
          <canvas ref={topCanvasRef} />
        </div>
      </div>
      <div>
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-1">Cross-Section (Side)</div>
        <div className="bg-white border border-slate-100 rounded-xl p-4 flex justify-center overflow-auto shadow-sm">
          <canvas ref={sideCanvasRef} />
        </div>
      </div>
    </div>
  );
};
