import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, CalendarDays, Menu, PanelLeftClose, PanelLeftOpen, AlertTriangle, Copy } from 'lucide-react';
import { NAV } from './Sidebar.jsx';
import { useReports } from '../hooks/useReports.jsx';
import { isIncomplete } from '../utils/reportExtractor.js';

export default function Header({ collapsed, onToggleCollapse, onOpenMobile }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { activeReports, openDupGroups } = useReports();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const title = NAV.find((n) => (n.to === '/' ? pathname === '/' : pathname.startsWith(n.to)))?.title || 'Villa Scouting Report Manager';
  const incomplete = activeReports.filter((r) => isIncomplete(r) && !r.reviewed).length;
  const alerts = (openDupGroups.length ? 1 : 0) + (incomplete ? 1 : 0);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const today = new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <header className="glass sticky top-3 z-20 mx-3 mt-3 flex items-center gap-3 px-4 py-3 lg:mx-0 lg:mt-3">
      <button className="btn-ghost !p-2 lg:hidden" onClick={onOpenMobile} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
      <button className="btn-ghost hidden !p-2 lg:inline-flex" onClick={onToggleCollapse} aria-label="Toggle sidebar" title="Toggle sidebar">
        {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
      </button>
      <h1 className="min-w-0 flex-1 truncate text-lg font-bold text-white sm:text-xl">{title}</h1>
      <div className="hidden items-center gap-2 text-sm text-slate-300 md:flex"><CalendarDays className="h-4 w-4 text-cyan-300" />{today}</div>

      <div className="relative" ref={ref}>
        <button className="btn-ghost relative !p-2" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {alerts > 0 && <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-bold text-amber-950">{alerts}</span>}
        </button>
        {open && (
          <div className="glass absolute right-0 mt-2 w-72 space-y-1 bg-navy-900/95 p-3 text-sm">
            {alerts === 0 && <p className="p-2 text-slate-400">No alerts. Everything looks good.</p>}
            {openDupGroups.length > 0 && (
              <button className="flex w-full items-start gap-2 rounded-lg p-2 text-left hover:bg-white/5" onClick={() => { setOpen(false); navigate('/reports'); }}>
                <Copy className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" /> {openDupGroups.length} duplicate group(s) need your review
              </button>
            )}
            {incomplete > 0 && (
              <button className="flex w-full items-start gap-2 rounded-lg p-2 text-left hover:bg-white/5" onClick={() => { setOpen(false); navigate('/reports'); }}>
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" /> {incomplete} report(s) have missing information
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-sm font-bold text-white">A</div>
        <div className="hidden leading-tight sm:block">
          <div className="text-sm font-semibold text-white">Admin</div>
          <div className="text-[11px] text-slate-400">Group Leader</div>
        </div>
      </div>
    </header>
  );
}
