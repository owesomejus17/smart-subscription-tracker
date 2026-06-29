/**
 * Tiny structured logger. Kept dependency-free so it works in every
 * context (web process and cron worker) without extra setup. Swap the
 * internals for pino/winston later without touching call sites.
 */
const ts = () => new Date().toISOString();

export const logger = {
  info: (msg, meta) => console.log(`[${ts()}] [INFO]  ${msg}`, meta ?? ''),
  warn: (msg, meta) => console.warn(`[${ts()}] [WARN]  ${msg}`, meta ?? ''),
  error: (msg, meta) => console.error(`[${ts()}] [ERROR] ${msg}`, meta ?? ''),
  debug: (msg, meta) => {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[${ts()}] [DEBUG] ${msg}`, meta ?? '');
    }
  },
};
