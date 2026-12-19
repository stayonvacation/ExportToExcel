import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import { Building2, Filter, Search, UploadCloud, AlertTriangle, ArrowRight } from 'lucide-react';
import DateFilter from '../components/DateFilter.jsx';
import DuplicateWarning from '../components/DuplicateWarning.jsx';
import ReportsTable from '../components/ReportsTable.jsx';
import ReportModal from '../components/ReportModal.jsx';
import { useReports } from '../hooks/useReports.jsx';
import { isIncomplete } from '../utils/reportExtractor.js';

export default function ScoutingReports() {
  const { activeReports, dateFiltered, filterActive, filterError, agents, editReport, deleteReport, toggleReviewed, dupGroups, settings } = useReports();
  const [q, setQ] = useState('');
  const [agent, setAgent] = useState('');
  const [incompleteOnly, setIncompleteOnly] = useState(false);
  const [modal, setModal] = useState(null); // {id, mode}
  const [confirm, setConfirm] = useState(null);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return dateFiltered.filter((r) => {
      if (agent && r.reportingAgent !== agent) return false;
      if (incompleteOnly && !isIncomplete(r)) return false;
      if (s && !`${r.villaName} ${r.executiveName} ${r.ownerName}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [dateFiltered, q, agent, incompleteOnly]);

  const dupIds = useMemo(() => new Set(dupGroups.filter((g) => !g.resolved).flatMap((g) => g.reports.map((r) => r.id))), [dupGroups]);
  const current = modal ? activeReports.find((r) => r.id === modal.id) : null;

  if (activeReports.length === 0) {
    return (
      <div className="glass gradient-border mx-auto flex max-w-2xl flex-col items-center gap-4 px-6 py-16 text-center">
        <Building2 className="h-12 w-12 text-indigo-300" />
        <h2 className="text-xl font-bold text-white">No scouting reports yet</h2>
        <p className="text-sm text-slate-400">Upload an exported WhatsApp group chat ZIP and the villa scouting reports will appear here for preview and editing.</p>
        <Link to="/upload" className="btn-primary"><UploadCloud className="h-4 w-4" /> Upload WhatsApp Chat</Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <DateFilter compact />
      <DuplicateWarning />

      <div className="glass flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input className="input !pl-9" placeholder="Search villa, executive or owner name…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search reports" />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select className="input !w-auto" value={agent} onChange={(e) => setAgent(e.target.value)} aria-label="Filter by agent">
            <option value="">All agents</option>
            {agents.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" className="h-4 w-4 accent-indigo-500" checked={incompleteOnly} onChange={(e) => setIncompleteOnly(e.target.checked)} />
          <AlertTriangle className="h-4 w-4 text-amber-300" /> Incomplete only
        </label>
        <Link to="/export" className="btn-ghost ml-auto">Go to export <ArrowRight className="h-4 w-4" /></Link>
      </div>

      {rows.length === 0 ? (
        <div className="glass px-6 py-14 text-center text-slate-300">
          {filterActive && dateFiltered.length === 0 && !filterError
            ? 'No villa scouting reports found for the selected dates.'
            : 'No reports match your search or filters.'}
        </div>
      ) : (
        <ReportsTable
          rows={rows}
          dupIds={dupIds}
          datePref={settings.dateFormat}
          onView={(r) => setModal({ id: r.id, mode: 'view' })}
          onEdit={(r) => setModal({ id: r.id, mode: 'edit' })}
          onDelete={(r) => setConfirm(r)}
          onReview={(id) => toggleReviewed(id)}
        />
      )}

      <ReportModal
        report={current}
        mode={modal?.mode}
        onClose={() => setModal(null)}
        onEdit={(r) => setModal({ id: r.id, mode: 'edit' })}
        onSave={(id, patch) => { editReport(id, patch); setModal({ id, mode: 'view' }); toast.success('Report updated. Changes will be included in the Excel export.'); }}
      />

      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setConfirm(null)} />
            <div className="glass gradient-border relative w-full max-w-md bg-navy-900/95 p-6">
              <h3 className="text-lg font-bold text-white">Delete this report?</h3>
              <p className="mt-2 text-sm text-slate-300">“{confirm.villaName}” will be removed and excluded from the Excel export.</p>
              <div className="mt-5 flex justify-end gap-2">
                <button className="btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
                <button className="btn-danger" onClick={() => { deleteReport(confirm.id); setConfirm(null); toast.success('Report deleted.'); }}>Delete</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
