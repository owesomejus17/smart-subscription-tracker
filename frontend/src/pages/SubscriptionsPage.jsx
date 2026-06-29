import { useMemo, useState } from 'react';
import { Plus, Search, CreditCard, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSubscriptions } from '../hooks/useSubscriptions.js';
import { getErrorMessage } from '../lib/api.js';
import { CATEGORIES } from '../lib/constants.js';
import Modal from '../components/ui/Modal.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import SubscriptionForm from '../components/subscriptions/SubscriptionForm.jsx';
import SubscriptionCard from '../components/subscriptions/SubscriptionCard.jsx';

export default function SubscriptionsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const {
    subscriptions,
    loading,
    error,
    refresh,
    createSubscription,
    updateSubscription,
    toggleUnused,
    archiveSubscription,
    deleteSubscription,
  } = useSubscriptions();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const filtered = useMemo(() => {
    return subscriptions.filter((s) => {
      const matchesQuery = s.name.toLowerCase().includes(query.trim().toLowerCase());
      const matchesCategory = category === 'all' || s.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [subscriptions, query, category]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (sub) => {
    setEditing(sub);
    setModalOpen(true);
  };

  const handleSubmit = async (payload) => {
    if (editing) {
      await updateSubscription(editing._id, payload);
      toast.success('Subscription updated');
    } else {
      await createSubscription(payload);
      toast.success('Subscription added');
    }
    setModalOpen(false);
    setEditing(null);
  };

  const handleToggleUnused = async (sub) => {
    try {
      await toggleUnused(sub);
      toast.info(sub.isUnused ? 'Marked as used' : 'Marked as unused');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleArchive = async (sub) => {
    try {
      await archiveSubscription(sub._id);
      toast.success(`${sub.name} archived`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (sub) => {
    if (!window.confirm(`Permanently delete "${sub.name}"? This cannot be undone.`)) return;
    try {
      await deleteSubscription(sub._id);
      toast.success(`${sub.name} deleted`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Subscriptions</h1>
          <p className="text-sm text-slate-400">
            {subscriptions.length} active {subscriptions.length === 1 ? 'subscription' : 'subscriptions'}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary self-start">
          <Plus size={16} /> Add subscription
        </button>
      </header>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input pl-9"
            placeholder="Search subscriptions…"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input sm:w-52">
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* List states */}
      {loading && subscriptions.length === 0 ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Spinner label="Loading subscriptions…" />
        </div>
      ) : error ? (
        <div className="card p-8 text-center">
          <p className="text-rose-300">{error}</p>
          <button onClick={refresh} className="btn-primary mx-auto mt-4">
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState hasAny={subscriptions.length > 0} onAdd={openCreate} />
      ) : (
        <div className="space-y-3">
          {filtered.map((sub) => (
            <SubscriptionCard
              key={sub._id}
              sub={sub}
              onEdit={openEdit}
              onToggleUnused={handleToggleUnused}
              onArchive={handleArchive}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit subscription' : 'Add subscription'}
      >
        <SubscriptionForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => setModalOpen(false)}
          defaultCurrency={user?.currency || 'INR'}
        />
      </Modal>
    </div>
  );
}

function EmptyState({ hasAny, onAdd }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-600/15 text-brand-300">
        <CreditCard size={26} />
      </div>
      <h3 className="text-lg font-semibold text-white">
        {hasAny ? 'No matches found' : 'No subscriptions yet'}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-slate-400">
        {hasAny
          ? 'Try adjusting your search or category filter.'
          : 'Add your first subscription to start tracking spending and renewals.'}
      </p>
      {!hasAny && (
        <button onClick={onAdd} className="btn-primary mt-5">
          <Plus size={16} /> Add subscription
        </button>
      )}
    </div>
  );
}
