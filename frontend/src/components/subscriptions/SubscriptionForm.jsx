import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CATEGORIES, BILLING_CYCLES, PAYMENT_METHODS } from '../../lib/constants.js';
import { getErrorMessage } from '../../lib/api.js';

/** Returns yyyy-mm-dd for an <input type="date"> default value. */
const toDateInput = (date) => {
  const d = date ? new Date(date) : new Date();
  return d.toISOString().slice(0, 10);
};

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Create/edit form for a subscription. Controlled, with inline validation
 * and a single submit handler that delegates persistence to the caller.
 */
export default function SubscriptionForm({ initial, onSubmit, onCancel, defaultCurrency = 'INR' }) {
  const isEdit = Boolean(initial?._id);

  const [form, setForm] = useState({
    name: initial?.name || '',
    cost: initial?.cost ?? '',
    currency: initial?.currency || defaultCurrency,
    billingCycle: initial?.billingCycle || 'monthly',
    category: initial?.category || 'Entertainment',
    nextRenewalDate: toDateInput(initial?.nextRenewalDate),
    paymentMethod: initial?.paymentMethod || 'UPI',
    notes: initial?.notes || '',
    isUnused: initial?.isUnused || false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) return setError('Please enter a subscription name.');
    if (form.cost === '' || Number(form.cost) < 0) return setError('Please enter a valid cost.');

    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        cost: Number(form.cost),
        currency: form.currency.toUpperCase(),
        nextRenewalDate: new Date(form.nextRenewalDate).toISOString(),
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save subscription.'));
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}

      <div>
        <label className="label" htmlFor="name">Name</label>
        <input id="name" name="name" value={form.name} onChange={onChange} className="input" placeholder="Netflix, Spotify, Gym…" required />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="cost">Cost</label>
          <input id="cost" name="cost" type="number" min="0" step="0.01" value={form.cost} onChange={onChange} className="input" placeholder="499" required />
        </div>
        <div>
          <label className="label" htmlFor="currency">Currency</label>
          <input id="currency" name="currency" value={form.currency} onChange={onChange} maxLength={3} className="input uppercase" placeholder="INR" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="billingCycle">Billing cycle</label>
          <select id="billingCycle" name="billingCycle" value={form.billingCycle} onChange={onChange} className="input">
            {BILLING_CYCLES.map((c) => (
              <option key={c} value={c}>{cap(c)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="category">Category</label>
          <select id="category" name="category" value={form.category} onChange={onChange} className="input">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="nextRenewalDate">Next renewal</label>
          <input id="nextRenewalDate" name="nextRenewalDate" type="date" value={form.nextRenewalDate} onChange={onChange} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="paymentMethod">Payment method</label>
          <select id="paymentMethod" name="paymentMethod" value={form.paymentMethod} onChange={onChange} className="input">
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="notes">Notes <span className="text-slate-500">(optional)</span></label>
        <textarea id="notes" name="notes" value={form.notes} onChange={onChange} rows={2} maxLength={500} className="input resize-none" placeholder="Plan tier, shared account, etc." />
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-3">
        <input type="checkbox" name="isUnused" checked={form.isUnused} onChange={onChange} className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-brand-600 focus:ring-brand-500" />
        <span className="text-sm">
          <span className="font-medium text-slate-200">Mark as unused</span>
          <span className="block text-xs text-slate-500">Flag for cancellation suggestions</span>
        </span>
      </label>

      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost flex-1">Cancel</button>
        <button type="submit" disabled={submitting} className="btn-primary flex-1">
          {submitting && <Loader2 size={16} className="animate-spin" />}
          {isEdit ? 'Save changes' : 'Add subscription'}
        </button>
      </div>
    </form>
  );
}
