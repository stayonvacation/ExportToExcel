import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Pencil, Save, X } from 'lucide-react';
import { FIELD_DEFS, NOT_PROVIDED, getMissingFields, isMissing } from '../utils/reportExtractor.js';
import { formatISO } from '../utils/dateFilter.js';
import { useReports } from '../hooks/useReports.jsx';

function ViewField({ def, report, datePref }) {
  let value;
  if (def.key === 'scoutingDate') {
    value = report.scoutingDate ? formatISO(report.scoutingDate, datePref) : report.scoutingDateRaw ? `${report.scoutingDateRaw} (could not be read as a date)` : NOT_PROVIDED;
  } else value = report[def.key];
  const missing = def.key === 'scoutingDate' ? !report.scoutingDate : isMissing(value);
  return (
    <div className={def.multi ? 'sm:col-span-2' : ''}>
      <div className="label">{def.label}</div>
      <div className={`whitespace-pre-wrap rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm ${missing ? 'text-amber-200' : 'text-slate-100'}`}>{value}</div>
    </div>
  );
}

export default function ReportModal({ report, mode = 'view', onClose, onEdit, onSave }) {
  const { settings } = useReports();
  const [draft, setDraft] = useState(null);
  const editing = mode === 'edit';

  useEffect(() => {
    if (!report) return;
    const d = { scoutingDate: report.scoutingDate };
    FIELD_DEFS.forEach((f) => { if (f.key !== 'scoutingDate') d[f.key] = report[f.key] === NOT_PROVIDED ? '' : report[f.key]; });
    setDraft(d);
  }, [report?.id, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = () => {
    const patch = {};
    FIELD_DEFS.forEach((f) => {
      if (f.key === 'scoutingDate') return;
      const v = (draft[f.key] || '').trim();
      patch[f.key] = v === '' ? NOT_PROVIDED : v;
    });
    patch.scoutingDate = draft.scoutingDate || '';
    if (patch.scoutingDate !== report.scoutingDate) patch.scoutingDateRaw = patch.scoutingDate ? formatISO(patch.scoutingDate, settings.dateFormat) : '';
    onSave(report.id, patch);
  };

  const missing = report ? getMissingFields(report) : [];

  return (
    <AnimatePresence>
      {report && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ y: 30, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
            className="glass gradient-border relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden bg-navy-900/95"
            role="dialog" aria-modal="true"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 p-5">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-white">{editing ? 'Edit report' : 'Villa scouting report'} · {report.villaName}</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Reporting agent: <span className="text-slate-200">{report.reportingAgent}</span> · Posted: <span className="text-slate-200">{report.messageTimestampText || 'Not Provided'}</span>
                </p>
              </div>
              <button className="btn-ghost !p-2" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>

            <div className="overflow-y-auto p-5">
              {(missing.length > 0 || report.notes?.length > 0) && (
                <div className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">
                  <div className="mb-1 flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" /> Needs review</div>
                  {missing.length > 0 && <div>Missing: {missing.join(', ')}</div>}
                  {report.notes?.map((n, i) => <div key={i}>{n}</div>)}
                </div>
              )}
              {!editing && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {FIELD_DEFS.map((f) => <ViewField key={f.key} def={f} report={report} datePref={settings.dateFormat} />)}
                </div>
              )}
              {editing && draft && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {FIELD_DEFS.map((f) => (
                    <div key={f.key} className={f.multi ? 'sm:col-span-2' : ''}>
                      <label className="label" htmlFor={`f-${f.key}`}>{f.label}</label>
                      {f.key === 'scoutingDate' ? (
                        <>
                          <input id="f-scoutingDate" type="date" className="input" value={draft.scoutingDate} onChange={(e) => setDraft({ ...draft, scoutingDate: e.target.value })} />
                          {report.scoutingDateRaw && <p className="mt-1 text-xs text-slate-500">Originally written as: “{report.scoutingDateRaw}”</p>}
                        </>
                      ) : f.multi ? (
                        <textarea id={`f-${f.key}`} rows={f.key === 'description' ? 4 : 3} className="input" value={draft[f.key]} placeholder={NOT_PROVIDED} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
                      ) : (
                        <input id={`f-${f.key}`} className="input" value={draft[f.key]} placeholder={NOT_PROVIDED} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/10 p-4">
              {editing ? (
                <>
                  <button className="btn-ghost" onClick={onClose}>Cancel</button>
                  <button className="btn-primary" onClick={save}><Save className="h-4 w-4" /> Save changes</button>
                </>
              ) : (
                <>
                  {report.reviewed && <span className="badge mr-auto bg-emerald-400/15 text-emerald-200"><CheckCircle2 className="h-3 w-3" /> Reviewed</span>}
                  <button className="btn-ghost" onClick={onClose}>Close</button>
                  <button className="btn-primary" onClick={() => onEdit(report)}><Pencil className="h-4 w-4" /> Edit</button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
