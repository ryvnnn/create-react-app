import { useState } from 'react';

const PALETTE = [
  '#ef4444', // red
  '#f97316', // orange
  '#eab308', // yellow
  '#22c55e', // green
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#ffffff', // white
  '#6b7280', // gray
  '#1e293b', // dark
  '#d97706', // amber
];

export default function ColorPanel({
  regionCount,
  colors,
  selectedRegion,
  onSelectRegion,
  onColorChange,
  angleDeg,
  onAngleChange,
  onExport,
  onReset,
  exporting,
}) {
  const [showAngle, setShowAngle] = useState(false);

  // Count faces per region (colors array length = regionCount)
  const uniqueColors = [...new Set(colors)];

  return (
    <div className="flex flex-col h-full bg-slate-900 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
        <div>
          <h2 className="text-white font-semibold text-sm">Color Regions</h2>
          <p className="text-slate-400 text-xs">{regionCount} regions detected</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAngle((v) => !v)}
            className="text-slate-400 hover:text-white transition-colors p-1"
            title="Edge angle settings"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </button>
          <button
            onClick={onReset}
            className="text-slate-400 hover:text-white transition-colors p-1"
            title="Load new file"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Angle slider */}
      {showAngle && (
        <div className="px-4 py-3 bg-slate-800/60 border-b border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-300 text-xs font-medium">Edge angle threshold</span>
            <span className="text-sky-400 text-xs font-mono">{angleDeg}°</span>
          </div>
          <input
            type="range"
            min="5"
            max="90"
            step="1"
            value={angleDeg}
            onChange={(e) => onAngleChange(Number(e.target.value))}
            className="w-full accent-sky-500"
          />
          <p className="text-slate-500 text-xs mt-1">
            Lower = more regions (sharper edges only). Higher = fewer, broader regions.
          </p>
        </div>
      )}

      {/* Selected region color picker */}
      {selectedRegion !== null && (
        <div className="px-4 py-3 border-b border-slate-700 bg-slate-800/40">
          <p className="text-slate-300 text-xs font-medium mb-2">
            Region {selectedRegion + 1} color
          </p>
          <div className="grid grid-cols-6 gap-2">
            {PALETTE.map((hex) => (
              <button
                key={hex}
                onClick={() => onColorChange(selectedRegion, hex)}
                style={{ backgroundColor: hex }}
                className={`w-9 h-9 rounded-lg border-2 transition-transform active:scale-95 ${
                  colors[selectedRegion] === hex
                    ? 'border-white scale-110'
                    : 'border-transparent'
                }`}
              />
            ))}
            <input
              type="color"
              value={colors[selectedRegion] || '#808080'}
              onChange={(e) => onColorChange(selectedRegion, e.target.value)}
              className="w-9 h-9 rounded-lg cursor-pointer border-2 border-slate-600"
              title="Custom color"
            />
          </div>
        </div>
      )}

      {/* Region list */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        <p className="text-slate-500 text-xs mb-3 uppercase tracking-wide">
          {selectedRegion === null ? 'Tap a region in the model' : 'All regions'}
        </p>
        <div className="space-y-1.5">
          {Array.from({ length: regionCount }, (_, i) => (
            <button
              key={i}
              onClick={() => onSelectRegion(i === selectedRegion ? null : i)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                selectedRegion === i
                  ? 'bg-slate-600 ring-1 ring-slate-400'
                  : 'bg-slate-800 hover:bg-slate-700'
              }`}
            >
              <div
                className="w-6 h-6 rounded-md flex-shrink-0 border border-white/20"
                style={{ backgroundColor: colors[i] || '#808080' }}
              />
              <span className="text-white text-sm">Region {i + 1}</span>
              {selectedRegion === i && (
                <span className="ml-auto text-sky-400 text-xs">selected</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Export */}
      <div className="px-4 py-4 border-t border-slate-700 bg-slate-800">
        <div className="flex items-center gap-2 mb-3">
          {uniqueColors.map((c) => (
            <div
              key={c}
              className="w-5 h-5 rounded-full border border-white/20"
              style={{ backgroundColor: c }}
            />
          ))}
          <span className="text-slate-400 text-xs ml-1">{uniqueColors.length} colors used</span>
        </div>
        <button
          onClick={onExport}
          disabled={exporting}
          className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500
            text-white font-semibold py-3 px-4 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2"
        >
          {exporting ? (
            <>
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              Exporting…
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Export Multi-Color 3MF
            </>
          )}
        </button>
      </div>
    </div>
  );
}
