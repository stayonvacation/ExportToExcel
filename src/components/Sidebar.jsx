import { NavLink } from 'react-router-dom';
import { Building2, LayoutDashboard, UploadCloud, ClipboardList, FileSpreadsheet, Settings, X } from 'lucide-react';
import { useReports } from '../hooks/useReports.jsx';

export const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, title: 'Dashboard' },
  { to: '/upload', label: 'Upload WhatsApp Chat', icon: UploadCloud, title: 'Upload WhatsApp Chat' },
  { to: '/reports', label: 'Scouting Reports', icon: ClipboardList, title: 'Scouting Reports' },
  { to: '/export', label: 'Export Excel', icon: FileSpreadsheet, title: 'Export Excel' },
  { to: '/settings', label: 'Settings', icon: Settings, title: 'Settings' },
];

function Brand({ collapsed, name }) {
  return (
    <div className="flex items-center gap-3 px-1">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 shadow-lg shadow-indigo-900/50">
        <Building2 className="h-6 w-6 text-white" />
      </div>
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div className="truncate text-sm font-bold text-white" title={name}>{name}</div>
          <div className="text-[11px] text-cyan-300/80">WhatsApp → Excel</div>
        </div>
      )}
    </div>
  );
}

function Links({ collapsed, onNavigate }) {
  const { openDupGroups } = useReports();
  return (
    <nav className="mt-8 flex flex-col gap-1.5">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onNavigate}
          title={label}
          className={({ isActive }) =>
            `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              isActive ? 'bg-gradient-to-r from-indigo-500/30 to-violet-500/10 text-white shadow-inner ring-1 ring-indigo-400/40' : 'text-slate-400 hover:bg-white/5 hover:text-white'
            } ${collapsed ? 'justify-center' : ''}`
          }
        >
          <Icon className="h-5 w-5 shrink-0" />
          {!collapsed && <span className="truncate">{label}</span>}
          {to === '/reports' && openDupGroups.length > 0 && (
            <span className={`rounded-full bg-amber-400/90 px-1.5 text-[10px] font-bold text-amber-950 ${collapsed ? 'absolute right-1 top-1' : 'ml-auto'}`}>{openDupGroups.length}</span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Sidebar({ collapsed, mobileOpen, onClose }) {
  const { settings } = useReports();
  return (
    <>
      <aside className={`glass fixed inset-y-3 left-3 z-30 hidden flex-col rounded-2xl p-4 transition-all duration-300 lg:flex ${collapsed ? 'w-[84px]' : 'w-64'}`}>
        <Brand collapsed={collapsed} name={settings.appName} />
        <Links collapsed={collapsed} />
        {!collapsed && <p className="mt-auto px-2 text-[11px] leading-relaxed text-slate-500">All files are processed locally in your browser. Nothing is uploaded.</p>}
      </aside>

      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-navy-900/95 p-5 backdrop-blur-xl transition-transform duration-300 lg:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between">
          <Brand collapsed={false} name={settings.appName} />
          <button className="btn-ghost !p-2" onClick={onClose} aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <Links collapsed={false} onNavigate={onClose} />
      </aside>
    </>
  );
}
