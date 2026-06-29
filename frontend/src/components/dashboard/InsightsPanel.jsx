import { Lightbulb, TrendingDown, Sparkles } from 'lucide-react';
import { formatCurrency } from '../../lib/format.js';

/**
 * Smart Insights engine (client view). Surfaces the unused-subscription
 * savings opportunity and an explicit cancellation suggestion. Renders a
 * positive "all optimised" state when nothing is flagged.
 */
export default function InsightsPanel({ summary, unusedSubscriptions = [], currency = 'INR' }) {
  const hasUnused = unusedSubscriptions.length > 0;

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-800 bg-gradient-to-r from-amber-500/10 to-transparent px-5 py-4">
        <Lightbulb size={18} className="text-amber-300" />
        <h2 className="text-base font-semibold text-white">Smart insights</h2>
      </div>

      <div className="p-5">
        {hasUnused ? (
          <>
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
              <TrendingDown size={20} className="mt-0.5 shrink-0 text-amber-300" />
              <div>
                <p className="font-semibold text-amber-100">
                  Cancel {unusedSubscriptions.length} unused{' '}
                  {unusedSubscriptions.length === 1 ? 'subscription' : 'subscriptions'} to save{' '}
                  {formatCurrency(summary?.potentialYearlySavings, currency)}/year
                </p>
                <p className="mt-1 text-sm text-amber-200/80">
                  That&apos;s {formatCurrency(summary?.potentialMonthlySavings, currency)} back in your
                  pocket every month.
                </p>
              </div>
            </div>

            <ul className="space-y-2">
              {unusedSubscriptions.map((sub) => (
                <li
                  key={sub._id}
                  className="flex items-center justify-between rounded-lg bg-slate-800/50 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">{sub.name}</p>
                    <p className="text-xs text-slate-500">{sub.category}</p>
                  </div>
                  <p className="text-sm font-semibold text-rose-300">
                    -{formatCurrency(sub.monthlyCost, currency)}/mo
                  </p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-emerald-500/15 text-emerald-300">
              <Sparkles size={22} />
            </div>
            <p className="font-medium text-slate-200">Your subscriptions look optimised</p>
            <p className="mt-1 max-w-xs text-sm text-slate-500">
              Mark anything you no longer use as &quot;Unused&quot; and we&apos;ll flag savings here.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
