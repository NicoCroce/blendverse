import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Lock = { name: string };

/** navigator.locks en memoria: el modo shared mantiene el lock hasta que el callback resuelve. */
const createFakeLocks = () => {
  const held: Lock[] = [];
  const request = vi.fn(
    async (name: string, _options: unknown, callback: () => Promise<void>) => {
      const lock = { name };
      held.push(lock);
      try {
        await callback();
      } finally {
        held.splice(held.indexOf(lock), 1);
      }
    },
  );
  const query = vi.fn(async () => ({ held: [...held] }));
  return { held, request, query };
};

describe('sessionTabs', () => {
  let locks: ReturnType<typeof createFakeLocks>;
  let tabs: typeof import('../sessionTabs');

  const stubLocks = (value: unknown) =>
    Object.defineProperty(navigator, 'locks', {
      value,
      configurable: true,
    });

  beforeEach(async () => {
    vi.resetModules();
    locks = createFakeLocks();
    stubLocks(locks);
    tabs = await import('../sessionTabs');
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'locks');
  });

  /** Lock tomado por "otra pestaña": no pasa por el módulo bajo prueba. */
  const holdFromOtherTab = (sessionId: string) => {
    void locks.request(`session:${sessionId}`, {}, () => new Promise(() => {}));
    locks.request.mockClear();
  };

  it('is used by other tab when another tab holds the session', async () => {
    holdFromOtherTab('a');

    expect(await tabs.isUsedByOtherTab('a')).toBe(true);
  });

  it('is not used by other tab when nobody holds the session', async () => {
    expect(await tabs.isUsedByOtherTab('a')).toBe(false);
  });

  it('does not count its own lock', async () => {
    tabs.holdTab('a');

    expect(await tabs.isUsedByOtherTab('a')).toBe(false);
    expect(locks.held).toHaveLength(0);
  });

  it('does not count a lock of another session', async () => {
    holdFromOtherTab('b');

    expect(await tabs.isUsedByOtherTab('a')).toBe(false);
  });

  it('holds the lock until releaseTab is called', async () => {
    tabs.holdTab('a');
    await vi.waitFor(() => expect(locks.held).toHaveLength(1));

    await tabs.releaseTab();

    expect(locks.held).toHaveLength(0);
  });

  it('does not request another lock when holdTab repeats the same session', async () => {
    tabs.holdTab('a');
    tabs.holdTab('a');

    expect(locks.request).toHaveBeenCalledTimes(1);
  });

  it('RN10: assumes no other tab without navigator.locks and holdTab does not fail', async () => {
    stubLocks(undefined);

    expect(() => tabs.holdTab('a')).not.toThrow();
    expect(await tabs.isUsedByOtherTab('a')).toBe(false);
  });
});
