import type { PersistedClient } from '@tanstack/react-query-persist-client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createIDBPersister } from '../Indexdb';
import { setDataSession, writeSession } from '../session';

const { store } = vi.hoisted(() => ({ store: new Map<string, unknown>() }));

vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => store.get(key)),
  set: vi.fn(async (key: string, value: unknown) => void store.set(key, value)),
  del: vi.fn(async (key: string) => void store.delete(key)),
  update: vi.fn(
    async (key: string, updater: (v: unknown) => unknown) =>
      void store.set(key, updater(store.get(key))),
  ),
}));

const client = (tag: string) =>
  ({ timestamp: 1, buster: tag, clientState: {} }) as PersistedClient;

describe('createIDBPersister', () => {
  const persister = createIDBPersister('key');

  beforeEach(() => {
    store.clear();
    setDataSession(null);
  });

  describe('persistClient', () => {
    it('saves the client with its session when the mark matches', async () => {
      writeSession({ id: 'a', userId: 1 });
      setDataSession('a');

      await persister.persistClient(client('x'));

      expect(store.get('key')).toEqual({ sessionId: 'a', client: client('x') });
    });

    it('RN9: does not write when the mark is another session', async () => {
      writeSession({ id: 'b', userId: 2 });
      setDataSession('a');

      await persister.persistClient(client('x'));

      expect(store.get('key')).toBeUndefined();
    });

    it('RN9: does not write when the mark no longer exists', async () => {
      setDataSession('a');

      await persister.persistClient(client('x'));

      expect(store.get('key')).toBeUndefined();
    });

    it('RN9: does not write when the mark changes right before the updater runs', async () => {
      const idb = await import('idb-keyval');
      writeSession({ id: 'a', userId: 1 });
      setDataSession('a');
      vi.mocked(idb.update).mockImplementationOnce(
        async (key: IDBValidKey, updater: (v: unknown) => unknown) => {
          writeSession({ id: 'b', userId: 2 });
          store.set(String(key), updater(store.get(String(key))));
        },
      );

      await persister.persistClient(client('x'));

      expect(store.get('key')).toBeUndefined();
    });

    it('RN9: keeps what was stored by the other session', async () => {
      const other = { sessionId: 'b', client: client('other') };
      store.set('key', other);
      writeSession({ id: 'b', userId: 2 });
      setDataSession('a');

      await persister.persistClient(client('x'));

      expect(store.get('key')).toBe(other);
    });

    it('saves when there is no session at all', async () => {
      await persister.persistClient(client('x'));

      expect(store.get('key')).toEqual({
        sessionId: null,
        client: client('x'),
      });
    });
  });

  describe('restoreClient', () => {
    it('returns the client when the stored session matches', async () => {
      store.set('key', { sessionId: 'a', client: client('x') });
      setDataSession('a');

      expect(await persister.restoreClient()).toEqual(client('x'));
    });

    it('returns undefined when the stored data is from another session', async () => {
      store.set('key', { sessionId: 'b', client: client('x') });
      setDataSession('a');

      expect(await persister.restoreClient()).toBeUndefined();
    });

    it('returns undefined when the stored data has the old format without sessionId', async () => {
      store.set('key', client('x'));
      setDataSession('a');

      expect(await persister.restoreClient()).toBeUndefined();
    });

    it('restores without session when both sides are null', async () => {
      await persister.persistClient(client('x'));

      expect(await persister.restoreClient()).toEqual(client('x'));
    });
  });
});
