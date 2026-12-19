import { AlertTriangle, Check, CheckCircle2, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import { useReports } from '../hooks/useReports.jsx';
import { formatISO } from '../utils/dateFilter.js';

export default function DuplicateWarning() {
  const { dupGroups, openDupGroups, keepOnlyOne, keepAll, settings } = useReports();
  if (!dupGroups.length) return null;

  return (
    <div className="glass gradient-border border-amber-400/30 p-5">
      <div className="mb-3 flex items-center gap-2">
        {openDupGroups.length ? <AlertTriangle className="h-5 w-5 text-amber-300" /> : <CheckCircle2 className="h-5 w-5 text-emerald-300" />}
        <h3 className="font-semibold text-white">
          {openDupGroups.length ? `${openDupGroups.length} possible duplicate group(s) detected` : 'All duplicate warnings resolved'}
        </h3>
      </div>
      <p className="mb-4 text-sm text-slate-400">
        These reports share the same villa name, address, scouting date and executive. Choose which to keep. Duplicates must be resolved before export.
      </p>
      <div className="space-y-4">
        {dupGroups.map((g) => (
          <div key={g.key} className={`rounded-xl border p-3 ${g.resolved ? 'border-emerald-400/20 bg-emerald-400/5' : 'border-amber-400/30 bg-amber-400/5'}`}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-semibold text-white"><Copy className="h-4 w-4 text-amber-300" />{g.reports[0].villaName} · {formatISO(g.reports[0].scoutingDate, settings.dateFormat) || 'No date'}</span>
              {g.resolved ? <span className="badge bg-emerald-400/15 text-emerald-200"><Check className="h-3 w-3" /> Kept as separate submissions</span> : (
                <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => { keepAll(g.reports.map((r) => r.id), g.key); toast.success('Both kept as separate submissions.'); }}>Keep all – separate submissions</button>
              )}
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {g.reports.map((r, i) => (
                <div key={r.id} className="rounded-lg border border-white/10 bg-navy-900/60 p-3 text-xs text-slate-300">
                  <div className="mb-1 font-semibold text-slate-100">Submission {i + 1} · {r.reportingAgent}</div>
                  <div>Posted: {r.messageTimestampText || '—'}</div>
                  <div className="truncate">Owner: {r.ownerName} · {r.ownerContact}</div>
                  <div className="truncate">Address: {r.address.replace(/\n/g, ', ')}</div>
                  {!g.resolved && (
                    <button className="btn-primary mt-2 !px-3 !py-1.5 text-xs" onClick={() => { keepOnlyOne(r.id, g.reports.map((x) => x.id)); toast.success('Kept this report and removed the others.'); }}>
                      Keep this one only
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
