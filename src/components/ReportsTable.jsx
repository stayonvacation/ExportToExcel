import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCheck, CheckCircle2, ChevronLeft, ChevronRight, Copy, Eye, Pencil, Trash2 } from 'lucide-react';
import { formatISO } from '../utils/dateFilter.js';
import { getMissingFields, hasInvalidDate, isMissing } from '../utils/reportExtractor.js';

const PAGE_SIZES = [10, 25, 50, 100];

const Cell = ({ v, className = '' }) => (
  <td className={`px-3 py-3 align-top text-sm ${isMissing(v) ? 'text-slate-500 italic' : 'text-slate-200'} ${className}`}>
    <div className="max-w-[220px] truncate" title={String(v).replace(/\n/g, ' ')}>{String(v).replace(/\n/g, ', ')}</div>
  </td>
);

function Actions({ r, onView, onEdit, onDelete, onReview }) {
  const btn = 'rounded-lg p-1.5 transition hover:bg-white/10';
  return (
    <div className="flex items-center gap-0.5">
      <button className={`${btn} text-cyan-300`} title="View full report" aria-label="View" onClick={() => onView(r)}><Eye className="h-4 w-4" /></button>
      <button className={`${btn} text-indigo-300`} title="Edit report" aria-label="Edit" onClick={() => onEdit(r)}><Pencil className="h-4 w-4" /></button>
      <button className={`${btn} ${r.reviewed ? 'text-emerald-300' : 'text-slate-400'}`} title={r.reviewed ? 'Reviewed – click to unmark' : 'Mark as reviewed'} aria-label="Mark as reviewed" onClick={() => onReview(r.id)}><CheckCheck className="h-4 w-4" /></button>
      <button className={`${btn} text-rose-300`} title="Delete report" aria-label="Delete" onClick={() => onDelete(r)}><Trash2 className="h-4 w-4" /></button>
    </div>
  );
}

function Flags({ r, dupIds }) {
  const missing = getMissingFields(r);
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {missing.length > 0 && (
        <span className="badge bg-amber-400/15 text-amber-200" title={`Missing: ${missing.join(', ')}`}><AlertTriangle className="h-3 w-3" /> {hasInvalidDate(r) ? 'Check date' : `${missing.length} missing`}</span>
      )}
      {dupIds.has(r.id) && <span className="badge bg-rose-400/15 text-rose-200"><Copy className="h-3 w-3" /> Duplicate?</span>}
      {r.reviewed && <span className="badge bg-emerald-400/15 text-emerald-200"><CheckCircle2 className="h-3 w-3" /> Reviewed</span>}
      {r.edited && <span className="badge bg-indigo-400/15 text-indigo-200">Edited</span>}
    </div>
  );
}

export default function ReportsTable({ rows, dupIds = new Set(), datePref = 'DMY', onView, onEdit, onDelete, onReview }) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  useEffect(() => { if (page > pages) setPage(pages); }, [pages, page]);
  const start = (page - 1) * size;
  const slice = rows.slice(start, start + size);
  const act = { onView, onEdit, onDelete, onReview };
  const dateText = (r) => (r.scoutingDate ? formatISO(r.scoutingDate, datePref) : r.scoutingDateRaw || 'Not Provided');

  return (
    <div className="glass gradient-border overflow-hidden">
      {/* desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1100px] text-left">
          <thead>
            <tr className="border-b border-white/10 bg-white/5 text-xs uppercase tracking-wider text-slate-400">
              {['Sr. No.', 'Villa Name', 'Address', 'Owner Name', 'Owner Contact', 'Manager Name', 'Manager Contact', 'Meeting Scheduled', 'Executive Name', 'Scouting Date', 'Actions'].map((h) => (
                <th key={h} className="whitespace-nowrap px-3 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {slice.map((r, i) => (
                <motion.tr key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="border-b border-white/5 transition hover:bg-white/[0.04]">
                  <td className="px-3 py-3 align-top text-sm text-slate-400">{start + i + 1}</td>
                  <td className="px-3 py-3 align-top text-sm font-semibold text-white">
                    <div className="max-w-[220px] truncate" title={r.villaName}>{r.villaName}</div>
                    <Flags r={r} dupIds={dupIds} />
                  </td>
                  <Cell v={r.address} />
                  <Cell v={r.ownerName} />
                  <Cell v={r.ownerContact} />
                  <Cell v={r.managerName} />
                  <Cell v={r.managerContact} />
                  <Cell v={r.meetingScheduled} />
                  <Cell v={r.executiveName} />
                  <td className={`whitespace-nowrap px-3 py-3 align-top text-sm ${r.scoutingDate ? 'text-slate-200' : 'text-amber-300'}`}>{dateText(r)}</td>
                  <td className="px-3 py-3 align-top"><Actions r={r} {...act} /></td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {/* mobile cards */}
      <div className="divide-y divide-white/5 md:hidden">
        {slice.map((r, i) => (
          <div key={r.id} className="space-y-1 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs text-slate-500">#{start + i + 1} · {dateText(r)}</div>
                <div className="truncate font-semibold text-white">{r.villaName}</div>
              </div>
              <Actions r={r} {...act} />
            </div>
            <div className="text-xs text-slate-400">Owner: <span className="text-slate-200">{r.ownerName}</span> · Executive: <span className="text-slate-200">{r.executiveName}</span></div>
            <div className="truncate text-xs text-slate-400">{String(r.address).replace(/\n/g, ', ')}</div>
            <Flags r={r} dupIds={dupIds} />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-sm text-slate-400">
        <div className="flex items-center gap-2">
          Rows
          <select className="input !w-auto !py-1.5" value={size} onChange={(e) => { setSize(+e.target.value); setPage(1); }}>
            {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <span>{rows.length ? `${start + 1}–${Math.min(start + size, rows.length)} of ${rows.length}` : '0 results'}</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost !p-2" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
          <span>Page {page} / {pages}</span>
          <button className="btn-ghost !p-2" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}
