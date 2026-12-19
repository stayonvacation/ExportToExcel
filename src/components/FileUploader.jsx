import { useRef, useState } from 'react';
import { FileArchive, UploadCloud } from 'lucide-react';

export default function FileUploader({ onFile, disabled = false, fileName = '' }) {
  const input = useRef(null);
  const [drag, setDrag] = useState(false);

  const pick = (files) => {
    const f = files && files[0];
    if (f && !disabled) onFile(f);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files); }}
      className={`glass gradient-border relative flex flex-col items-center justify-center gap-4 border-2 border-dashed px-6 py-14 text-center transition-all ${
        drag ? 'scale-[1.01] border-cyan-300/70 bg-cyan-400/10' : 'border-white/15'
      } ${disabled ? 'opacity-60' : ''}`}
    >
      <div className="relative">
        <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-indigo-500 to-cyan-400 opacity-40 blur-xl" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 shadow-2xl shadow-indigo-900/60">
          {fileName ? <FileArchive className="h-10 w-10 text-white" /> : <UploadCloud className="h-10 w-10 text-white" />}
        </div>
      </div>
      <div>
        <h3 className="text-xl font-bold text-white">{fileName || 'Upload your exported WhatsApp group chat ZIP file.'}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          Drag &amp; drop the <span className="font-semibold text-slate-200">.zip</span> here, or choose it from your device. In WhatsApp: open the group → ⋮ → More → Export chat.
          Your file is read locally and never leaves this browser.
        </p>
      </div>
      <input ref={input} type="file" accept=".zip,application/zip,application/x-zip-compressed" className="hidden" onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
      <button className="btn-primary" disabled={disabled} onClick={() => input.current?.click()}>
        <UploadCloud className="h-4 w-4" /> {fileName ? 'Choose a different ZIP' : 'Choose ZIP file'}
      </button>
      <span className="text-xs text-slate-500">Supported format: .zip</span>
    </div>
  );
}
