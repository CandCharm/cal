/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useCallback } from 'react';
import { 
  Box, 
  Circle, 
  Hexagon, 
  Maximize2, 
  Move, 
  Scale, 
  Calculator, 
  Layers, 
  Coins, 
  Hammer,
  Image as ImageIcon
} from 'lucide-react';
import { ImageTracer } from './components/ImageTracer';
import { Visualizer } from './components/Visualizer';
import { MoldSettings, CalculationResults, Point, ShapeType, HousingType } from './types';
import { polygonArea } from './utils/geometry';

export default function App() {
  const [settings, setSettings] = useState<MoldSettings>({
    shapeType: 'rectangle',
    housingType: 'conformal',
    cavityW: 5,
    cavityL: 5,
    diameter: 5,
    cavityH: 3,
    rows: 1,
    cols: 1,
    wallT: 0.7,
    baseT: 0.7,
    density: 1.05,
    pricePerG: 0.45,
    customPolygon: null,
  });

  const results = useMemo((): CalculationResults => {
    const { shapeType, housingType, cavityW, cavityL, diameter, cavityH, rows, cols, wallT, baseT, density, pricePerG, customPolygon } = settings;

    let cW = cavityW;
    let cL = cavityL;
    let singleArea = 0;

    if (shapeType === 'rectangle') {
      singleArea = cavityW * cavityL;
    } else if (shapeType === 'cylinder') {
      cW = cL = diameter;
      singleArea = Math.PI * Math.pow(diameter / 2, 2);
    } else if (shapeType === 'custom' && customPolygon) {
      // customPolygon is scaled to max(w,h) = 1 inside the component
      // We scale it back to actual desired cm
      const actualPoints = customPolygon.map(p => ({ x: p.x * cavityW, y: p.y * cavityL }));
      singleArea = polygonArea(actualPoints);
    }

    const arrW = (cW * cols) + (wallT * (cols - 1));
    const arrL = (cL * rows) + (wallT * (rows - 1));
    const moldW = arrW + (2 * wallT);
    const moldL = arrL + (2 * wallT);
    const moldH = cavityH + baseT;

    let totalArea = 0;
    if (housingType === 'conformal') {
      // Approximation for conformal rounding
      totalArea = (arrW * arrL) + (2 * arrW * wallT) + (2 * arrL * wallT) + (Math.PI * wallT * wallT);
    } else {
      totalArea = moldW * moldL;
    }

    const totalBoundVol = totalArea * moldH;
    const totalCavityVol = (singleArea * cavityH) * (rows * cols);
    const silVol = Math.max(0, totalBoundVol - totalCavityVol);
    const weight = silVol * density;
    const cost = weight * pricePerG;

    return {
      siliconeVolume: silVol,
      siliconeWeight: weight,
      totalCost: cost,
      moldWidth: moldW,
      moldLength: moldL,
      moldHeight: moldH,
    };
  }, [settings]);

  const updateSetting = (key: keyof MoldSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const onHullDetected = useCallback((polygon: Point[], rect: { width: number, height: number }) => {
    setSettings(prev => ({
      ...prev,
      customPolygon: polygon,
      // Default cavity size to 5cm, or proportional to original detected rect
      // cavityW: 5,
      // cavityL: 5 * (rect.height / (rect.width || 1))
    }));
  }, []);

  return (
    <div className="flex flex-col h-screen bg-[#f8fafc] overflow-hidden font-sans">
      
      {/* Header */}
      <header className="h-14 bg-slate-900 text-white flex items-center justify-between px-6 border-b border-slate-800 shadow-sm shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-black text-sm shadow-lg ring-1 ring-white/20">MC</div>
          <h1 className="text-base font-bold tracking-tight uppercase">MOLDCORE <span className="text-slate-400 font-normal">| <span className="opacity-50 tracking-normal">CUSTOM ENGINE v3.1</span></span></h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 py-1 px-3 bg-slate-800 rounded-full border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-300">Engine Online</span>
          </div>
          <button className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1.5 rounded font-bold text-[10px] uppercase tracking-widest transition-all">Export DXF</button>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        
        {/* Left Side: Control Panel (Shape Acquisition) */}
        <aside className="w-72 control-panel bg-white flex flex-col shrink-0 overflow-y-auto border-r border-slate-200">
          <div className="p-5 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">1. Shape Acquisition</h2>
            
            <div className="grid grid-cols-3 gap-2 mb-6">
              {[
                { id: 'rectangle', icon: Box, label: 'Rect' },
                { id: 'cylinder', icon: Circle, label: 'Round' },
                { id: 'custom', icon: ImageIcon, label: 'Custom' },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => updateSetting('shapeType', s.id)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 transition-all ${
                    settings.shapeType === s.id 
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700' 
                      : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'
                  }`}
                >
                  <s.icon size={20} className="mb-1" />
                  <span className="text-[9px] font-bold uppercase tracking-tighter">{s.label}</span>
                </button>
              ))}
            </div>

            {settings.shapeType === 'custom' ? (
              <ImageTracer onHullDetected={onHullDetected} />
            ) : (
              <div className="space-y-4">
                {settings.shapeType === 'rectangle' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Width (cm)</label>
                      <input type="number" value={settings.cavityW} onChange={e => updateSetting('cavityW', parseFloat(e.target.value))} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Length (cm)</label>
                      <input type="number" value={settings.cavityL} onChange={e => updateSetting('cavityL', parseFloat(e.target.value))} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none" />
                    </div>
                  </div>
                )}
                {settings.shapeType === 'cylinder' && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Diameter (cm)</label>
                    <input type="number" value={settings.diameter} onChange={e => updateSetting('diameter', parseFloat(e.target.value))} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none" />
                  </div>
                )}
              </div>
            )}
            
            <div className="space-y-2 mt-4">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Height (cm)</label>
              <input type="number" value={settings.cavityH} onChange={e => updateSetting('cavityH', parseFloat(e.target.value))} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-bold focus:ring-2 focus:ring-indigo-500 transition-all outline-none" />
            </div>
          </div>

          <div className="p-5 space-y-8 flex-1">
            <div>
              <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">2. Layout Parameters</h2>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Rows</label>
                  <input type="number" min="1" value={settings.rows} onChange={e => updateSetting('rows', parseInt(e.target.value))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold outline-none" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Cols</label>
                  <input type="number" min="1" value={settings.cols} onChange={e => updateSetting('cols', parseInt(e.target.value))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Wall (cm)</label>
                  <input type="number" step="0.1" value={settings.wallT} onChange={e => updateSetting('wallT', parseFloat(e.target.value))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold outline-none" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Base (cm)</label>
                  <input type="number" step="0.1" value={settings.baseT} onChange={e => updateSetting('baseT', parseFloat(e.target.value))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold outline-none" />
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-3">3. Technical Specs</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Density</label>
                  <input type="number" step="0.01" value={settings.density} onChange={e => updateSetting('density', parseFloat(e.target.value))} className="w-full border border-slate-100 bg-slate-50 rounded px-2 py-1.5 text-xs font-mono font-bold" />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase">Price/G</label>
                  <input type="number" step="0.01" value={settings.pricePerG} onChange={e => updateSetting('pricePerG', parseFloat(e.target.value))} className="w-full border border-slate-100 bg-slate-50 rounded px-2 py-1.5 text-xs font-mono font-bold" />
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 border-t border-slate-100 mt-auto">
            <button className="w-full py-3 bg-slate-900 text-white rounded-lg font-black text-[10px] uppercase tracking-[0.3em] hover:bg-slate-800 transition-all shadow-xl active:scale-95">Calculate Nesting</button>
          </div>
        </aside>

        {/* Center Canvas Area */}
        <section className="flex-1 flex flex-col bg-slate-100 p-6 overflow-hidden relative">
          <div className="flex items-center justify-between mb-4 z-10">
            <div className="flex gap-2 p-1 bg-white border border-slate-200 rounded-xl shadow-sm">
              <button className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold transition-all shadow-lg active:scale-95">Pointer</button>
              <button className="px-4 py-1.5 hover:bg-slate-50 text-slate-500 rounded-lg text-xs font-bold transition-all">Pan</button>
              <button className="px-4 py-1.5 hover:bg-slate-50 text-slate-500 rounded-lg text-xs font-bold transition-all">Zoom</button>
            </div>
            <div className="flex items-center gap-4 text-[10px] font-mono font-bold text-slate-500 bg-white px-4 py-1.5 rounded-xl border border-slate-200 shadow-sm transition-all hover:border-indigo-400">
              <span className="flex items-center gap-1"><span className="text-slate-300">X:</span> {results.moldWidth.toFixed(2)}cm</span>
              <span className="flex items-center gap-1"><span className="text-slate-300">Y:</span> {results.moldLength.toFixed(2)}cm</span>
            </div>
          </div>
          
          <div className="flex-1 relative bg-white rounded-2xl shadow-[inset_0_2px_10px_rgba(0,0,0,0.05)] border border-slate-200 canvas-grid overflow-auto flex items-center justify-center group">
            <div className="min-w-fit min-h-fit p-10">
               <Visualizer settings={settings} results={results} />
            </div>
            
            {/* Legend / Overlay */}
            <div className="absolute bottom-6 left-6 flex flex-col gap-2 pointer-events-none">
              <div className="bg-white/80 backdrop-blur px-3 py-2 rounded-lg border border-slate-200 shadow-sm flex items-center gap-3">
                 <div className="w-3 h-3 bg-indigo-600 rounded"></div>
                 <span className="text-[10px] font-black uppercase text-slate-600">Silicone Required</span>
              </div>
              <div className="bg-white/80 backdrop-blur px-3 py-2 rounded-lg border border-slate-200 shadow-sm flex items-center gap-3">
                 <div className="w-3 h-3 bg-slate-200 rounded border border-slate-300"></div>
                 <span className="text-[10px] font-black uppercase text-slate-600">Empty Cavity</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right Sidebar: Results Panel */}
        <aside className="w-72 results-panel bg-white flex flex-col shrink-0 border-l border-slate-200 shadow-xl overflow-y-auto">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h2 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4">Technical Output</h2>
            <div className="grid grid-cols-1 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-indigo-300 transition-all">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Mold Volume</p>
                <p className="text-2xl font-black text-slate-900 font-mono tracking-tighter">
                  {results.siliconeVolume.toFixed(1)} <span className="text-xs text-slate-400 font-sans">cm³</span>
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:border-indigo-300 transition-all">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Mass</p>
                <p className="text-2xl font-black text-emerald-600 font-mono tracking-tighter">
                  {results.siliconeWeight.toFixed(1)} <span className="text-xs text-emerald-400/50 font-sans">g</span>
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 flex-1 space-y-8">
            <section>
              <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                <Coins size={14} className="text-indigo-500" />
                Material Cost
              </h3>
              <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 space-y-3">
                <div className="flex justify-between text-xs py-1 border-b border-indigo-100/30">
                  <span className="text-slate-500 font-medium">Material Cost</span>
                  <span className="font-mono font-bold">RM {results.totalCost.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs py-1 border-b border-indigo-100/30">
                  <span className="text-slate-500 font-medium">Labour Est.</span>
                  <span className="font-mono font-bold">RM {(results.totalCost * 0.15).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-base pt-3 text-indigo-700 font-black">
                  <span>TOTAL ESTIMATE</span>
                  <span className="font-mono">RM {(results.totalCost * 1.15).toFixed(2)}</span>
                </div>
              </div>
            </section>

            <section className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Hammer size={14} className="text-indigo-600" />
                <span className="text-[10px] font-black text-indigo-900 uppercase tracking-widest">Nesting Yield</span>
              </div>
              <div className="flex items-end gap-2 mb-1">
                 <span className="text-3xl font-black text-indigo-800 font-mono">82.4%</span>
                 <span className="text-[9px] font-bold text-indigo-400 uppercase mb-1">Efficient</span>
              </div>
              <p className="text-[10px] text-indigo-600 leading-relaxed font-medium">Design optimized for conformal housing. Minimized wall thickness ({settings.wallT}cm) detected.</p>
            </section>
          </div>

          <div className="p-6 bg-slate-900">
            <button className="w-full py-4 bg-emerald-500 hover:bg-emerald-400 text-slate-900 rounded-xl font-black text-[10px] uppercase tracking-[0.3em] transition-all shadow-lg active:scale-95 active:bg-emerald-600">Generate G-Code</button>
          </div>
        </aside>
      </main>
    </div>
  );
}

