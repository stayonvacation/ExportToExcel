import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Copy, FileSpreadsheet, UploadCloud } from 'lucide-react';
import DateFilter from '../components/DateFilter.jsx';
import ExportButton from '../components/ExportButton.jsx';
import { useReports } from '../hooks/useReports.jsx';
import { buildFilename, formatISO } from '../utils/dateFilter.js';
import { hasInvalidDate, isIncomplete } from '../utils/reportExtractor.js';

export default function ExportExcel() {
  const { activeReports, exportable, filter, filterError, filterActive, openDupGroups, settings, history } = useReports();

  if (activeReports.length === 0) {
    return (
      <div className="glass gradient-border mx-auto flex max-w-2xl flex-col items-center gap-4 px-6 py-16 text-center">
        <FileSpreadsheet className="h-12 w-12 text-emerald-300" />
        <h2 className="text-xl font-bold text-white">Nothing to export yet</h2>
        <p className="text-sm text-slate-400">Upload a WhatsApp chat ZIP first. Extracted reports can then be filtered by scouting date and exported.</p>
        <Link to="/upload" className="btn-primary"><UploadCloud className="h-4 w-4" /> Upload WhatsApp Chat</Link>
      </div>
    );
  }

  const ids = new Set(exportable.map((r) => r.id));
  const blocking = openDupGroups.filter((g) => g.reports.some((r) => ids.has(r.id)));
  const incomplete = exportable.filter(isIncomplete).length;
  const badDates = activeReports.filter(hasInvalidDate).length;
  const filename = buildFilename(filter, { pref: settings.dateFormat, prefix: settings.filenamePrefix, includeTimestamp: settings.includeTimestamp });
  const exports = history.filter((h) => h.type === 'export');
  const preview = exportable.slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <DateFilter />

      <div className="glass gradient-border p-6">
        <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white">{exportable.length} report{exportable.length === 1 ? '' : 's'} ready to export</h2>
            <p className="mt-1 truncate text-sm text-slate-400" title={filename}>File: <span className="font-mono text-cyan-200">{filename}</span></p>
            <p className="mt-1 text-xs text-slate-500">Includes your latest edits. Deleted reports are excluded. Only reports inside the selected scouting dates are exported.</p>
          </div>
          <ExportButton />
        </div>

        <div className="mt-5 space-y-2 text-sm">
          {exportable.length === 0 && !filterError && (
            <Msg tone="warn" icon={AlertTriangle}>{filterActive ? 'No villa scouting reports found for the selected dates.' : 'There are no reports to export.'} The export button is disabled.</Msg>
          )}
          {filterError && <Msg tone="bad" icon={AlertTriangle}>{filterError}</Msg>}
          {blocking.length > 0 && <Msg tone="warn" icon={Copy}>{blocking.length} duplicate warning(s) must be resolved first. <Link to="/reports" className="underline">Review duplicates</Link></Msg>}
          {incomplete > 0 && <Msg tone="info" icon={AlertTriangle}>{incomplete} report(s) in this export have missing fields (shown as “Not Provided”). <Link to="/reports" className="underline">Review</Link></Msg>}
          {badDates > 0 && <Msg tone="info" icon={AlertTriangle}>{badDates} report(s) have an unreadable scouting date and are excluded whenever a date filter is applied.</Msg>}
          {exportable.length > 0 && blocking.length === 0 && !filterError && <Msg tone="ok" icon={CheckCircle2}>Everything looks good – you can export now.</Msg>}
        </div>
      </div>

      {preview.length > 0 && (
        <div className="glass overflow-hidden">
          <div className="border-b border-white/10 px-5 py-3 text-sm font-semibold text-white">Preview (first {preview.length})</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead><tr className="text-xs uppercase tracking-wider text-slate-400">{['Sr.', 'Villa Name', 'Owner', 'Executive', 'Scouting Date', 'Reporting Agent'].map((h) => <th key={h} className="px-4 py-2">{h}</th>)}</tr></thead>
              <tbody>
                {preview.map((r, i) => (
                  <tr key={r.id} className="border-t border-white/5 text-slate-200">
                    <td className="px-4 py-2 text-slate-500">{i + 1}</td><td className="px-4 py-2 font-medium text-white">{r.villaName}</td><td className="px-4 py-2">{r.ownerName}</td>
                    <td className="px-4 py-2">{r.executiveName}</td><td className="px-4 py-2">{formatISO(r.scoutingDate, settings.dateFormat) || r.scoutingDateRaw || 'Not Provided'}</td><td className="px-4 py-2">{r.reportingAgent}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="glass p-5">
        <h3 className="mb-3 font-semibold text-white">Export history</h3>
        {exports.length === 0 ? <p className="text-sm text-slate-500">No exports yet.</p> : (
          <ul className="divide-y divide-white/5 text-sm">
            {exports.slice(0, 8).map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 truncate text-slate-200" title={h.fileName}>{h.fileName}</span>
                <span className="text-xs text-slate-400">{h.exportedCount} reports · {new Date(h.at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Msg({ tone, icon: Icon, children }) {
  const cls = { ok: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100', warn: 'border-amber-400/30 bg-amber-400/10 text-amber-100', bad: 'border-rose-400/30 bg-rose-400/10 text-rose-100', info: 'border-sky-400/30 bg-sky-400/10 text-sky-100' }[tone];
  return <div className={`flex items-start gap-2 rounded-xl border px-3 py-2 ${cls}`}><Icon className="mt-0.5 h-4 w-4 shrink-0" /><div>{children}</div></div>;
}
