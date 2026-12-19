import { Loader2 } from 'lucide-react';

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={`animate-spin ${className}`} />;
}

export default function Loader({ label = 'Working…', progress = null }) {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between text-sm text-slate-300">
        <span className="flex items-center gap-2"><Spinner className="h-4 w-4 text-cyan-300" /> {label}</span>
        {progress !== null && <span className="tabular-nums text-slate-400">{Math.round(progress)}%</span>}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-all duration-300 ${progress === null ? 'w-1/3 animate-pulse' : ''}`}
          style={progress === null ? undefined : { width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
