import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { schedule, validate, stop, error } = vi.hoisted(() => ({
  schedule: vi.fn(),
  validate: vi.fn(() => true),
  stop: vi.fn(),
  error: vi.fn(),
}));

vi.mock('node-cron', () => ({ default: { schedule, validate } }));
vi.mock('@server/Infrastructure/utils/pino', () => ({
  logger: { info: vi.fn(), error, warn: vi.fn() },
}));

import {
  initScheduler,
  registerScheduledJob,
  resetScheduledJobs,
  startScheduledJobs,
} from '../index';

describe('Scheduler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    validate.mockReturnValue(true);
    schedule.mockReturnValue({ stop });
    resetScheduledJobs();
  });
  afterEach(() => {
    delete process.env.SCHEDULER_ENABLED;
  });

  it('agenda el job con cron y timezone', () => {
    registerScheduledJob({
      name: 'j',
      cron: '0 9 * * *',
      timezone: 'America/Argentina/Buenos_Aires',
      run: vi.fn(),
    });
    expect(schedule).not.toHaveBeenCalled();
    startScheduledJobs();
    expect(schedule).toHaveBeenCalledWith('0 9 * * *', expect.any(Function), {
      timezone: 'America/Argentina/Buenos_Aires',
    });
  });

  it('rechaza nombres duplicados y cron inválido', () => {
    registerScheduledJob({ name: 'j', cron: '* * * * *', run: vi.fn() });
    expect(() =>
      registerScheduledJob({ name: 'j', cron: '* * * * *', run: vi.fn() }),
    ).toThrow();
    validate.mockReturnValue(false);
    expect(() =>
      registerScheduledJob({ name: 'k', cron: 'nope', run: vi.fn() }),
    ).toThrow();
  });

  it('un error en run se loguea y no se propaga', async () => {
    const run = vi.fn().mockRejectedValue(new Error('boom'));
    registerScheduledJob({ name: 'j', cron: '* * * * *', run });
    startScheduledJobs();
    const callback = schedule.mock.calls[0][1] as () => Promise<void>;
    await expect(callback()).resolves.toBeUndefined();
    expect(run).toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it('initScheduler no arranca si SCHEDULER_ENABLED != "true"', () => {
    registerScheduledJob({ name: 'j', cron: '* * * * *', run: vi.fn() });
    expect(initScheduler()).toBe(false);
    expect(schedule).not.toHaveBeenCalled();
    process.env.SCHEDULER_ENABLED = 'true';
    expect(initScheduler()).toBe(true);
    expect(schedule).toHaveBeenCalledTimes(1);
  });
});
