import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { formatCurrency } from '../../lib/format.js';

/** 6-month forward cost projection (actual billing per calendar month). */
export default function ProjectionChart({ data = [], currency = 'INR' }) {
  const hasData = data.some((d) => d.amount > 0);

  return (
    <section className="card p-5">
      <header className="mb-4 flex items-center gap-2">
        <TrendingUp size={18} className="text-brand-400" />
        <h2 className="text-base font-semibold text-white">6-month projection</h2>
      </header>

      {!hasData ? (
        <div className="flex h-[280px] items-center justify-center text-center text-sm text-slate-500">
          Add subscriptions to project your upcoming spending.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#4f46e5" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={56}
              tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
            />
            <Tooltip
              cursor={{ fill: '#ffffff08' }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm shadow-xl">
                    <p className="font-medium text-white">{label}</p>
                    <p className="text-slate-400">{formatCurrency(payload[0].value, currency)}</p>
                  </div>
                );
              }}
            />
            <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={48}>
              {data.map((entry) => (
                <Cell key={entry.label} fill="url(#barFill)" />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}
