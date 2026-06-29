/**
 * Summary metric card used across the top of the dashboard.
 * `tone` switches the accent color so e.g. savings read as positive.
 */
const TONES = {
  brand: 'from-brand-600/20 to-brand-600/5 text-brand-300 ring-brand-500/20',
  emerald: 'from-emerald-600/20 to-emerald-600/5 text-emerald-300 ring-emerald-500/20',
  amber: 'from-amber-600/20 to-amber-600/5 text-amber-300 ring-amber-500/20',
  rose: 'from-rose-600/20 to-rose-600/5 text-rose-300 ring-rose-500/20',
};

export default function MetricCard({ icon: Icon, label, value, sublabel, tone = 'brand' }) {
  return (
    <div className="card animate-fade-in p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-400">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold text-white">{value}</p>
          {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
        </div>
        <div
          className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ring-1 ${TONES[tone]}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}
