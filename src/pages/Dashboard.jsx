import { Link } from 'react-router-dom';
import { Building2, Users, CheckCircle2, FileSpreadsheet, FileArchive, UploadCloud, ArrowRight, Activity } from 'lucide-react';
import DashboardCard from '../components/DashboardCard.jsx';
import { useReports } from '../hooks/useReports.jsx';

const when = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function Dashboard() {
  const { activeReports, agents, upload, exportable, history } = useReports();
  const hasData = activeReports.length > 0;
  const cards = [
    { icon: Building2, label: 'Total Villa Reports', value: activeReports.length, hint: hasData ? 'Currently loaded' : 'No reports loaded yet', accent: 'from-indigo-500 to-blue-500' },
    { icon: Users, label: 'Total Agents', value: agents.length, hint: agents.length ? agents.slice(0, 3).join(', ') + (agents.length > 3 ? '…' : '') : 'No agents yet', accent: 'from-violet-500 to-fuchsia-500' },
    { icon: CheckCircle2, label: 'Reports Extracted', value: upload ? upload.detected : 0, hint: upload ? 'From the last uploaded chat' : 'Upload a chat to begin', accent: 'from-cyan-400 to-blue-500' },
    { icon: FileSpreadsheet, label: 'Ready for Export', value: exportable.length, hint: 'Matching the current date filter', accent: 'from-emerald-400 to-cyan-500' },
    { icon: FileArchive, label: 'Last Uploaded Chat', value: upload ? upload.fileName : 'None', hint: upload ? when(upload.at) : 'No chat uploaded', accent: 'from-purple-500 to-indigo-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((c) => <DashboardCard key={c.label} {...c} />)}
      </div>

      {!hasData && (
        <div className="glass gradient-border flex flex-col items-center gap-4 px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 shadow-lg shadow-indigo-900/50"><UploadCloud className="h-8 w-8 text-white" /></div>
          <h2 className="text-xl font-bold text-white">Start by uploading a WhatsApp group chat</h2>
          <p className="max-w-lg text-sm text-slate-400">Export the villa scouting group from WhatsApp (Export chat), upload the ZIP here, pick the scouting dates and download a formatted Excel file. Everything stays in your browser.</p>
          <Link to="/upload" className="btn-primary">Upload WhatsApp Chat <ArrowRight className="h-4 w-4" /></Link>
        </div>
      )}

      <div className="glass gradient-border p-5">
        <div className="mb-4 flex items-center gap-2"><Activity className="h-5 w-5 text-cyan-300" /><h2 className="font-semibold text-white">Recent activity</h2></div>
        {history.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No activity yet. Uploads and exports will be listed here.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {history.slice(0, 8).map((h) => (
              <li key={h.id} className="flex items-start gap-3 py-3">
                <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${h.type === 'export' ? 'bg-emerald-400/15 text-emerald-300' : 'bg-indigo-400/15 text-indigo-300'}`}>
                  {h.type === 'export' ? <FileSpreadsheet className="h-4 w-4" /> : <FileArchive className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  {h.type === 'export' ? (
                    <>
                      <div className="truncate font-medium text-white" title={h.fileName}>Exported {h.fileName}</div>
                      <div className="text-xs text-slate-400">{h.exportedCount} reports · Scouting dates: {h.dateRange}</div>
                    </>
                  ) : (
                    <>
                      <div className="truncate font-medium text-white" title={h.fileName}>ZIP uploaded: {h.fileName}</div>
                      <div className="text-xs text-slate-400">{h.reportsDetected} report(s) detected{h.flagged ? ` · ${h.flagged} need review` : ''}</div>
                    </>
                  )}
                </div>
                <div className="shrink-0 text-xs text-slate-500">{when(h.at)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
