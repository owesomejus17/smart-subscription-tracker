import { Pencil, Archive, Trash2, EyeOff, Eye } from 'lucide-react';
import { formatCurrency, formatDate, relativeDays, daysUntil } from '../../lib/format.js';
import { colorForCategory } from '../../lib/constants.js';

const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

/** A single subscription row with quick actions. */
export default function SubscriptionCard({ sub, onEdit, onToggleUnused, onArchive, onDelete }) {
  const days = daysUntil(sub.nextRenewalDate);
  const urgent = days >= 0 && days <= 3;

  return (
    <div
      className={`card flex flex-col gap-4 p-4 transition hover:border-slate-700 sm:flex-row sm:items-center ${
        sub.isUnused ? 'ring-1 ring-amber-500/30' : ''
      }`}
    >
      <span
        className="hidden h-12 w-1.5 shrink-0 rounded-full sm:block"
        style={{ backgroundColor: colorForCategory(sub.category) }}
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-white">{sub.name}</h3>
          <span
            className="chip"
            style={{
              backgroundColor: `${colorForCategory(sub.category)}22`,
              color: colorForCategory(sub.category),
            }}
          >
            {sub.category}
          </span>
          {sub.isUnused && (
            <span className="chip bg-amber-500/15 text-amber-300">Unused</span>
          )}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {sub.paymentMethod} · Renews {formatDate(sub.nextRenewalDate)}{' '}
          <span className={urgent ? 'font-medium text-rose-400' : ''}>
            ({relativeDays(sub.nextRenewalDate)})
          </span>
        </p>
      </div>

      <div className="text-left sm:text-right">
        <p className="font-bold text-white">{formatCurrency(sub.cost, sub.currency)}</p>
        <p className="text-xs text-slate-500">/ {cap(sub.billingCycle)}</p>
      </div>

      <div className="flex items-center gap-1 border-t border-slate-800 pt-3 sm:border-0 sm:pt-0">
        <IconButton title={sub.isUnused ? 'Mark as used' : 'Mark as unused'} onClick={() => onToggleUnused(sub)}>
          {sub.isUnused ? <Eye size={16} /> : <EyeOff size={16} />}
        </IconButton>
        <IconButton title="Edit" onClick={() => onEdit(sub)}>
          <Pencil size={16} />
        </IconButton>
        <IconButton title="Archive" onClick={() => onArchive(sub)}>
          <Archive size={16} />
        </IconButton>
        <IconButton title="Delete" danger onClick={() => onDelete(sub)}>
          <Trash2 size={16} />
        </IconButton>
      </div>
    </div>
  );
}

function IconButton({ children, title, onClick, danger }) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 ${
        danger ? 'hover:text-rose-400' : 'hover:text-slate-100'
      }`}
    >
      {children}
    </button>
  );
}
