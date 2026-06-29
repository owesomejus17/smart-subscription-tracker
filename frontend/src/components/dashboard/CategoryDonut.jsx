import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import { colorForCategory } from '../../lib/constants.js';
import { formatCurrency } from '../../lib/format.js';

/** Category-wise monthly spend as a donut chart with a custom tooltip. */
export default function CategoryDonut({ data = [], currency = 'INR' }) {
  const total = data.reduce((sum, d) => sum + d.monthlyCost, 0);

  return (
    <section className="card p-5">
      <header className="mb-4 flex items-center gap-2">
        <PieIcon size={18} className="text-brand-400" />
        <h2 className="text-base font-semibold text-white">Spending by category</h2>
      </header>

      {data.length === 0 ? (
        <EmptyChart message="Add subscriptions to see your category breakdown." />
      ) : (
        <div className="relative">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data}
                dataKey="monthlyCost"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={105}
                paddingAngle={2}
                stroke="none"
              >
                {data.map((entry) => (
                  <Cell key={entry.category} fill={colorForCategory(entry.category)} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const { category, monthlyCost } = payload[0].payload;
                  const pct = total ? ((monthlyCost / total) * 100).toFixed(1) : 0;
                  return (
                    <div className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm shadow-xl">
                      <p className="font-medium text-white">{category}</p>
                      <p className="text-slate-400">
                        {formatCurrency(monthlyCost, currency)} / mo · {pct}%
                      </p>
                    </div>
                  );
                }}
              />
              <Legend
                verticalAlign="bottom"
                iconType="circle"
                formatter={(value) => <span className="text-xs text-slate-400">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Centered total overlay */}
          <div className="pointer-events-none absolute inset-x-0 top-[105px] -translate-y-1/2 text-center">
            <p className="text-xs text-slate-500">Monthly</p>
            <p className="text-lg font-bold text-white">{formatCurrency(total, currency)}</p>
          </div>
        </div>
      )}
    </section>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="flex h-[280px] items-center justify-center text-center text-sm text-slate-500">
      {message}
    </div>
  );
}
