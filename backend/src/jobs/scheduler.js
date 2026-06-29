import cron from 'node-cron';
import { connectDB, disconnectDB } from '../config/db.js';
import { runRenewalReminders } from './renewalReminder.job.js';
import { verifyEmailTransport } from '../services/email.service.js';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Standalone cron worker. Run it as its own process (`npm run worker`) so the
 * scheduled job is decoupled from the web API and can scale/restart
 * independently. A `--once` flag triggers a single run (handy for testing or
 * for invoking from an external scheduler such as a Kubernetes CronJob).
 */
async function bootstrap() {
  await connectDB();
  await verifyEmailTransport();

  const runOnce = process.argv.includes('--once');
  if (runOnce) {
    await runRenewalReminders();
    await disconnectDB();
    process.exit(0);
    return;
  }

  if (!cron.validate(config.reminder.cron)) {
    logger.error(`Invalid REMINDER_CRON expression: "${config.reminder.cron}"`);
    process.exit(1);
  }

  logger.info(
    `Renewal reminder worker started (schedule "${config.reminder.cron}", tz ${config.reminder.tz}, lead ${config.reminder.leadDays}d)`
  );

  let running = false; // prevent overlapping runs if one takes longer than the interval
  cron.schedule(
    config.reminder.cron,
    async () => {
      if (running) {
        logger.warn('Previous reminder run still in progress — skipping this tick');
        return;
      }
      running = true;
      try {
        await runRenewalReminders();
      } catch (err) {
        logger.error('Renewal reminder run threw', err);
      } finally {
        running = false;
      }
    },
    { timezone: config.reminder.tz }
  );
}

const shutdown = async (signal) => {
  logger.info(`${signal} received — shutting down worker`);
  await disconnectDB();
  process.exit(0);
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

bootstrap().catch((err) => {
  logger.error('Worker failed to start', err);
  process.exit(1);
});
