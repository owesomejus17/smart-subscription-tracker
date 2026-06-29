import { useState, useEffect, useCallback } from 'react';
import { api, getErrorMessage } from '../lib/api.js';

/**
 * Encapsulates all subscription + dashboard data fetching and mutations so
 * pages stay declarative. Re-fetches both the list and analytics after any
 * mutation, keeping the metric cards and charts in sync with edits.
 *
 * @param {object} [filters] query params for the list endpoint
 */
export function useSubscriptions(filters = {}) {
  const [subscriptions, setSubscriptions] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const filterKey = JSON.stringify(filters);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listRes, dashRes] = await Promise.all([
        api.get('/subscriptions', { params: filters }),
        api.get('/subscriptions/analytics/dashboard'),
      ]);
      setSubscriptions(listRes.data.data);
      setDashboard(dashRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load subscriptions.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createSubscription = useCallback(
    async (payload) => {
      const { data } = await api.post('/subscriptions', payload);
      await refresh();
      return data.data;
    },
    [refresh]
  );

  const updateSubscription = useCallback(
    async (id, updates) => {
      const { data } = await api.patch(`/subscriptions/${id}`, updates);
      await refresh();
      return data.data;
    },
    [refresh]
  );

  const toggleUnused = useCallback(
    (sub) => updateSubscription(sub._id, { isUnused: !sub.isUnused }),
    [updateSubscription]
  );

  const archiveSubscription = useCallback(
    async (id) => {
      await api.patch(`/subscriptions/${id}/archive`);
      await refresh();
    },
    [refresh]
  );

  const deleteSubscription = useCallback(
    async (id) => {
      await api.delete(`/subscriptions/${id}`);
      await refresh();
    },
    [refresh]
  );

  return {
    subscriptions,
    dashboard,
    loading,
    error,
    refresh,
    createSubscription,
    updateSubscription,
    toggleUnused,
    archiveSubscription,
    deleteSubscription,
  };
}
