import { CalendarClock, AlertTriangle } from 'lucide-react';
import { formatCurrency, formatDate, relativeDays, daysUntil } from '../../lib/format.js';
import { colorForCategory } from '../../lib/constants.js';

/** Renewals within the next 7 days, ordered by urgency (server-sorted). */
export default function UpcomingRenewals({ items = [] }) {
  return (
    <section className="card p-5">
      <header className="mb-4 flex items-center gap-2">
        <CalendarClock size={18} className="text-brand-400" />
        <h2 className="text-base font-semibold text-white">Upcoming renewals</h2>
        <span className="ml-auto chip bg-slate-800 text-slate-400">Next 7 days</span>
      </header>

      {items.length === 0 ? (
        <div className="flex h-32 items-center justify-center text-center text-sm text-slate-500">
          No renewals in the next 7 days. You&apos;re all set. 🎉
        </div>
      ) : (
        <ul className="divide-y divide-slate-800">
          {items.map((sub) => {
            const days = daysUntil(sub.nextRenewalDate);
            const urgent = days <= 2;
            return (
              <li key={sub._id} className="flex items-center gap-3 py-3">
                <span
                  className="h-9 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: colorForCategory(sub.category) }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium text-slate-100">{sub.name}</p>
                    {sub.isUnused && (
                      <span className="chip bg-amber-500/15 text-amber-300">
                        <AlertTriangle size={11} /> Unused
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {sub.category} · {formatDate(sub.nextRenewalDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-100">
                    {formatCurrency(sub.cost, sub.currency)}
                  </p>
                  <p className={`text-xs font-medium ${urgent ? 'text-rose-400' : 'text-slate-500'}`}>
                    {relativeDays(sub.nextRenewalDate)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
