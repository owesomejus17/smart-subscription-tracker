import axios from 'axios';

/**
 * Single Axios instance for the whole app.
 * `withCredentials` ensures the HTTP-only auth cookies are sent on every
 * request and accepted on responses. The baseURL is relative so the Vite
 * dev proxy (and same-origin production deploys) just work.
 */
export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// ── Transparent access-token refresh ───────────────────────
// When a request fails with 401, attempt a single refresh and replay it.
// A shared promise prevents a thundering herd of refresh calls when several
// requests 401 at once.
let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    const isAuthEndpoint =
      original?.url?.includes('/auth/login') ||
      original?.url?.includes('/auth/register') ||
      original?.url?.includes('/auth/refresh');

    if (status === 401 && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      try {
        refreshPromise = refreshPromise || api.post('/auth/refresh');
        await refreshPromise;
        refreshPromise = null;
        return api(original);
      } catch (refreshError) {
        refreshPromise = null;
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

/** Extracts a human-friendly message from an Axios error. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.details?.length) return data.details[0].message;
  return data?.message || error?.message || fallback;
}
