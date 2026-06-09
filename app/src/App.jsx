import { useState, useEffect, useCallback, useRef } from 'react';
import FileUpload from './components/FileUpload';
import ModelViewer from './components/ModelViewer';
import ColorPanel from './components/ColorPanel';
import { parseSTL } from './utils/stlParser';
import { parse3MF, indexedToFlat } from './utils/threemfParser';
import { detectRegions } from './utils/edgeDetection';
import { exportMulticolor3MF } from './utils/threemfExporter';

// Generate a visually distinct default palette for N regions
function buildDefaultColors(count) {
  const palette = [
    '#ef4444', '#3b82f6', '#22c55e', '#f97316',
    '#8b5cf6', '#06b6d4', '#eab308', '#ec4899',
    '#14b8a6', '#f43f5e', '#84cc16', '#a855f7',
  ];
  return Array.from({ length: count }, (_, i) => palette[i % palette.length]);
}

const DEFAULT_ANGLE = 30;

export default function App() {
  const [file, setFile] = useState(null);
  const [flatVerts, setFlatVerts] = useState(null);
  const [regionIds, setRegionIds] = useState(null);
  const [regionCount, setRegionCount] = useState(0);
  const [colors, setColors] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [angleDeg, setAngleDeg] = useState(DEFAULT_ANGLE);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [exporting, setExporting] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const angleRef = useRef(angleDeg);
  const flatVertsRef = useRef(null);

  // Parse file on load
  useEffect(() => {
    if (!file) return;
    setLoading(true);
    setLoadingMsg('Reading file…');

    (async () => {
      try {
        let verts;
        const buf = await file.arrayBuffer();

        if (file.name.toLowerCase().endsWith('.3mf')) {
          setLoadingMsg('Parsing 3MF…');
          const { vertices, indices } = await parse3MF(buf);
          verts = indexedToFlat(vertices, indices);
        } else {
          setLoadingMsg('Parsing STL…');
          verts = parseSTL(buf);
        }

        flatVertsRef.current = verts;
        setFlatVerts(verts);
        setLoadingMsg('Detecting edges…');

        // Detect regions in a microtask to allow the UI to update
        await new Promise((r) => setTimeout(r, 0));
        runDetection(verts, angleDeg);
      } catch (err) {
        alert(`Failed to parse file: ${err.message}`);
        setFile(null);
      } finally {
        setLoading(false);
        setLoadingMsg('');
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  function runDetection(verts, angle) {
    setLoadingMsg('Detecting edges…');
    const { regionIds: ids, regionCount: count } = detectRegions(verts, angle);
    setRegionIds(ids);
    setRegionCount(count);
    setColors(buildDefaultColors(count));
    setSelectedRegion(null);
  }

  // Re-run detection when angle changes (debounced)
  const angleTimer = useRef(null);
  function handleAngleChange(deg) {
    setAngleDeg(deg);
    angleRef.current = deg;
    clearTimeout(angleTimer.current);
    angleTimer.current = setTimeout(() => {
      if (!flatVertsRef.current) return;
      setLoading(true);
      setLoadingMsg('Re-detecting edges…');
      setTimeout(() => {
        runDetection(flatVertsRef.current, angleRef.current);
        setLoading(false);
        setLoadingMsg('');
      }, 0);
    }, 400);
  }

  const handleColorChange = useCallback((regionId, hex) => {
    setColors((prev) => {
      const next = [...prev];
      next[regionId] = hex;
      return next;
    });
  }, []);

  async function handleExport() {
    if (!flatVerts || !regionIds) return;
    setExporting(true);
    try {
      const blob = await exportMulticolor3MF(
        flatVerts,
        regionIds,
        colors,
        file.name.replace(/\.(stl|3mf)$/i, '')
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name.replace(/\.(stl|3mf)$/i, '_multicolor.3mf');
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      alert(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  }

  if (!file) {
    return <FileUpload onFile={setFile} />;
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 gap-4">
        <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-300 text-sm">{loadingMsg}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-900 overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center gap-3 px-4 py-3 bg-slate-800 border-b border-slate-700 flex-shrink-0">
        <button
          onClick={() => { setFile(null); setFlatVerts(null); }}
          className="text-slate-400 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-white font-medium text-sm truncate">{file.name}</p>
          <p className="text-slate-400 text-xs">{regionCount} regions · tap model to select</p>
        </div>
        <button
          onClick={() => setPanelOpen((v) => !v)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            panelOpen ? 'bg-sky-600 text-white' : 'bg-slate-700 text-slate-300'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
          </svg>
          Colors
        </button>
      </div>

      {/* Main content */}
      <div className="flex-1 relative overflow-hidden">
        {/* 3D viewer */}
        <div className={`absolute inset-0 transition-all duration-300 ${panelOpen ? 'right-[280px]' : ''}`}>
          {flatVerts && regionIds && (
            <ModelViewer
              flatVerts={flatVerts}
              regionIds={regionIds}
              regionCount={regionCount}
              colors={colors}
              selectedRegion={selectedRegion}
              onRegionClick={(rid) => {
                setSelectedRegion((prev) => (prev === rid ? null : rid));
                setPanelOpen(true);
              }}
            />
          )}
        </div>

        {/* Color panel (slide-in from right) */}
        <div
          className={`absolute top-0 right-0 bottom-0 w-[280px] transition-transform duration-300 ${
            panelOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <ColorPanel
            regionCount={regionCount}
            colors={colors}
            selectedRegion={selectedRegion}
            onSelectRegion={setSelectedRegion}
            onColorChange={handleColorChange}
            angleDeg={angleDeg}
            onAngleChange={handleAngleChange}
            onExport={handleExport}
            onReset={() => { setFile(null); setFlatVerts(null); }}
            exporting={exporting}
          />
        </div>

        {/* Hint overlay when panel is closed and no region selected */}
        {!panelOpen && (
          <div className="absolute bottom-6 left-0 right-0 flex justify-center pointer-events-none">
            <div className="bg-black/60 backdrop-blur-sm text-white text-xs px-4 py-2 rounded-full">
              Tap model to select region · pinch to zoom
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
