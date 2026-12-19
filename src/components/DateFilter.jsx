import { CalendarDays, FilterX } from 'lucide-react';
import { useReports } from '../hooks/useReports.jsx';
import { describeRange, formatISO } from '../utils/dateFilter.js';

export default function DateFilter({ compact = false }) {
  const { filter, setFilter, filterError, filterActive, dateFiltered, activeReports, settings } = useReports();
  const set = (patch) => setFilter((f) => ({ ...f, ...patch }));
  const setMode = (mode) => setFilter((f) => ({ mode, from: f.from, to: mode === 'single' ? '' : f.to }));
  const hint = settings.dateFormat === 'MDY' ? 'MM/DD/YYYY' : 'DD/MM/YYYY';

  return (
    <div className="glass gradient-border p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-cyan-300" />
          <h3 className="font-semibold text-white">Scouting Date Filter</h3>
        </div>
        <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1 text-sm">
          {[['single', 'Single date'], ['range', 'Date range']].map(([m, label]) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-lg px-3 py-1.5 font-medium transition ${filter.mode === m ? 'bg-indigo-500 text-white shadow' : 'text-slate-300 hover:text-white'}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className={`grid gap-4 ${filter.mode === 'range' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} items-end`}>
        <div>
          <label className="label" htmlFor="df-from">{filter.mode === 'single' ? 'Scouting Date' : 'From Date'}</label>
          <input id="df-from" type="date" className="input" value={filter.from} onChange={(e) => set({ from: e.target.value })} />
        </div>
        {filter.mode === 'range' && (
          <div>
            <label className="label" htmlFor="df-to">To Date</label>
            <input id="df-to" type="date" min={filter.from || undefined} className="input" value={filter.to} onChange={(e) => set({ to: e.target.value })} />
          </div>
        )}
        <button className="btn-ghost" onClick={() => setFilter({ mode: filter.mode, from: '', to: '' })} disabled={!filterActive && !filter.from && !filter.to}>
          <FilterX className="h-4 w-4" /> Clear filter
        </button>
      </div>

      {filterError ? (
        <p className="mt-3 text-sm text-rose-300">{filterError}</p>
      ) : (
        <p className="mt-3 text-sm text-slate-400">
          {filterActive ? (
            <>Showing <b className="text-white">{dateFiltered.length}</b> of {activeReports.length} reports for <b className="text-cyan-200">{describeRange(filter, settings.dateFormat)}</b>.</>
          ) : (
            <>No date filter applied – all {activeReports.length} reports are included. Dates are matched against each report’s own Scouting Date ({hint}).</>
          )}
        </p>
      )}
      {!compact && filter.from && filter.mode === 'single' && <span className="sr-only">{formatISO(filter.from)}</span>}
    </div>
  );
}
