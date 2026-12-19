import TiltCard from './TiltCard.jsx';

export default function DashboardCard({ icon: Icon, label, value, hint, accent = 'from-indigo-500 to-violet-500' }) {
  return (
    <TiltCard>
      <div className="glass gradient-border group relative h-full overflow-hidden p-5">
        <div className={`pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${accent} opacity-25 blur-2xl transition-opacity group-hover:opacity-50`} />
        <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accent} shadow-lg shadow-black/30`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</div>
        <div className="mt-1 truncate text-2xl font-bold text-white" title={String(value)}>{value}</div>
        {hint && <div className="mt-1 truncate text-xs text-slate-400" title={hint}>{hint}</div>}
      </div>
    </TiltCard>
  );
}
