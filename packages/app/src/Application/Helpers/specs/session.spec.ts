import { afterEach, describe, expect, it } from 'vitest';
import {
  isDataCurrent,
  nextSession,
  readSession,
  SESSION_KEY,
  setDataSession,
  writeSession,
} from '../session';

describe('session', () => {
  afterEach(() => {
    setDataSession(null);
  });

  describe('readSession', () => {
    it('returns null when there is no mark', () => {
      expect(readSession()).toBeNull();
    });

    it('reads the old "true" mark as a legacy session without user', () => {
      localStorage.setItem(SESSION_KEY, 'true');

      expect(readSession()).toEqual({ id: 'legacy', userId: null });
    });

    it('returns null when the stored value is not valid JSON', () => {
      localStorage.setItem(SESSION_KEY, '{no-json');

      expect(readSession()).toBeNull();
    });

    it('reads a stored mark', () => {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ id: 'a', userId: 7 }));

      expect(readSession()).toEqual({ id: 'a', userId: 7 });
    });
  });

  describe('nextSession', () => {
    it('keeps the id when the same user logs in again', () => {
      writeSession({ id: 'a', userId: 7 });

      expect(nextSession(7)).toEqual({ id: 'a', userId: 7 });
    });

    it('changes the id when another user logs in', () => {
      writeSession({ id: 'a', userId: 7 });

      const next = nextSession(8);

      expect(next.userId).toBe(8);
      expect(next.id).not.toBe('a');
    });

    it('creates a new id when there is no mark', () => {
      const next = nextSession(7);

      expect(next.userId).toBe(7);
      expect(next.id).toEqual(expect.any(String));
    });

    it('creates a new id when the userId is null', () => {
      writeSession({ id: 'a', userId: null });

      expect(nextSession(null).id).not.toBe('a');
    });

    it('creates a new id when the mark is the legacy one', () => {
      localStorage.setItem(SESSION_KEY, 'true');

      expect(nextSession(7).id).not.toBe('legacy');
    });
  });

  describe('writeSession', () => {
    it('RN7: stores only the id and userId keys', () => {
      writeSession({ id: 'a', userId: 7 });

      const stored = JSON.parse(localStorage.getItem(SESSION_KEY)!);
      expect(Object.keys(stored).sort()).toEqual(['id', 'userId']);
    });
  });

  describe('isDataCurrent', () => {
    it('is true when the tab data belongs to the current session', () => {
      writeSession({ id: 'a', userId: 7 });
      setDataSession('a');

      expect(isDataCurrent()).toBe(true);
    });

    it('is false when the tab data belongs to another session', () => {
      writeSession({ id: 'b', userId: 8 });
      setDataSession('a');

      expect(isDataCurrent()).toBe(false);
    });

    it('is true when there is neither mark nor tab data', () => {
      expect(isDataCurrent()).toBe(true);
    });
  });
});
