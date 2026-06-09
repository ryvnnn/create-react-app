import { useRef, useState } from 'react';

export default function FileUpload({ onFile }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(files) {
    const file = files[0];
    if (!file) return;
    const name = file.name.toLowerCase();
    if (!name.endsWith('.stl') && !name.endsWith('.3mf')) {
      alert('Please upload a .stl or .3mf file');
      return;
    }
    onFile(file);
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-900 p-6">
      <div className="max-w-sm w-full text-center">
        <div className="mb-8">
          <div className="text-6xl mb-4">🎨</div>
          <h1 className="text-3xl font-bold text-white mb-2">MultiColor Studio</h1>
          <p className="text-slate-400 text-sm">
            Turn any single-color STL into a multi-color Bambu print using automatic edge detection
          </p>
        </div>

        <div
          className={`border-2 border-dashed rounded-2xl p-8 cursor-pointer transition-all ${
            dragging
              ? 'border-sky-400 bg-sky-900/30'
              : 'border-slate-600 bg-slate-800/50 hover:border-slate-400'
          }`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <div className="text-4xl mb-3">📁</div>
          <p className="text-white font-medium mb-1">Tap to open file</p>
          <p className="text-slate-400 text-xs">STL or 3MF (Bambu)</p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".stl,.3mf"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          {[
            { icon: '🔍', label: 'Edge detect' },
            { icon: '🎨', label: 'Color regions' },
            { icon: '📤', label: 'Export 3MF' },
          ].map(({ icon, label }) => (
            <div key={label} className="bg-slate-800 rounded-xl p-3">
              <div className="text-xl mb-1">{icon}</div>
              <div className="text-slate-400 text-xs">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
