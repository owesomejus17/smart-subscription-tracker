import { Wallet, CalendarDays, Layers, PiggyBank, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubscriptions } from '../hooks/useSubscriptions.js';
import { formatCurrency } from '../lib/format.js';
import MetricCard from '../components/dashboard/MetricCard.jsx';
import CategoryDonut from '../components/dashboard/CategoryDonut.jsx';
import ProjectionChart from '../components/dashboard/ProjectionChart.jsx';
import UpcomingRenewals from '../components/dashboard/UpcomingRenewals.jsx';
import InsightsPanel from '../components/dashboard/InsightsPanel.jsx';
import Spinner from '../components/ui/Spinner.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const { dashboard, loading, error, refresh } = useSubscriptions();
  const currency = user?.currency || 'INR';

  if (loading && !dashboard) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner label="Crunching your numbers…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card mx-auto mt-10 max-w-md p-8 text-center">
        <p className="text-rose-300">{error}</p>
        <button onClick={refresh} className="btn-primary mx-auto mt-4">
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    );
  }

  const summary = dashboard?.summary;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Hello, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-slate-400">Here&apos;s your subscription overview.</p>
        </div>
        <button onClick={refresh} className="btn-ghost self-start" disabled={loading}>
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </header>

      {/* Metric summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={Wallet}
          label="Monthly spend"
          value={formatCurrency(summary?.totalMonthly, currency)}
          sublabel={`${formatCurrency(summary?.totalYearly, currency)} / year`}
          tone="brand"
        />
        <MetricCard
          icon={Layers}
          label="Active subscriptions"
          value={summary?.activeCount ?? 0}
          sublabel="Currently tracked"
          tone="brand"
        />
        <MetricCard
          icon={CalendarDays}
          label="Renewing soon"
          value={dashboard?.upcomingRenewals?.length ?? 0}
          sublabel="In the next 7 days"
          tone="amber"
        />
        <MetricCard
          icon={PiggyBank}
          label="Potential savings"
          value={formatCurrency(summary?.potentialYearlySavings, currency)}
          sublabel={`${summary?.unusedCount ?? 0} unused · per year`}
          tone="emerald"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CategoryDonut data={dashboard?.categoryBreakdown} currency={currency} />
        <ProjectionChart data={dashboard?.monthlyProjection} currency={currency} />
      </div>

      {/* Renewals + insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <UpcomingRenewals items={dashboard?.upcomingRenewals} />
        <InsightsPanel
          summary={summary}
          unusedSubscriptions={dashboard?.unusedSubscriptions}
          currency={currency}
        />
      </div>
    </div>
  );
}
