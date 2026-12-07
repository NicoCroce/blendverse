import cron from 'node-cron';
import type { ScheduledTask } from 'node-cron';
import { logger } from '@server/Infrastructure/utils/pino';

export interface ScheduledJob {
  /** Nombre único del job (se usa en los logs). */
  name: string;
  /** Expresión cron (node-cron). */
  cron: string;
  timezone?: string;
  run: () => Promise<void> | void;
}

const jobs = new Map<string, ScheduledJob>();
const tasks = new Map<string, ScheduledTask>();

/** Registra un job. Debe llamarse antes de `startScheduledJobs()`. */
export const registerScheduledJob = (job: ScheduledJob): void => {
  if (jobs.has(job.name)) {
    throw new Error(`Scheduled job "${job.name}" ya está registrado`);
  }
  if (!cron.validate(job.cron)) {
    throw new Error(
      `Expresión cron inválida para el job "${job.name}": ${job.cron}`,
    );
  }
  jobs.set(job.name, job);
};

/** Ejecuta un job; un error se loguea y nunca se propaga. */
const runSafely = async (job: ScheduledJob): Promise<void> => {
  logger.info({ job: job.name }, 'Scheduled job started');
  try {
    await job.run();
    logger.info({ job: job.name }, 'Scheduled job completed');
  } catch (error) {
    logger.error({ err: error, job: job.name }, 'Scheduled job failed');
  }
};

/** Agenda todos los jobs registrados (idempotente por job). */
export const startScheduledJobs = (): void => {
  for (const job of jobs.values()) {
    if (tasks.has(job.name)) continue;
    const task = cron.schedule(job.cron, () => runSafely(job), {
      timezone: job.timezone,
    });
    tasks.set(job.name, task);
    logger.info(
      { job: job.name, cron: job.cron, timezone: job.timezone },
      'Scheduled job registered',
    );
  }
};

/** Detiene todos los jobs agendados. */
export const stopScheduledJobs = (): void => {
  for (const task of tasks.values()) task.stop();
  tasks.clear();
};

/** Solo para tests: limpia el registro. */
export const resetScheduledJobs = (): void => {
  stopScheduledJobs();
  jobs.clear();
};

/** Arranca los jobs solo si SCHEDULER_ENABLED === 'true'. */
export const initScheduler = (): boolean => {
  if (process.env.SCHEDULER_ENABLED !== 'true') {
    logger.info('Scheduler deshabilitado (SCHEDULER_ENABLED != "true")');
    return false;
  }
  startScheduledJobs();
  return true;
};
