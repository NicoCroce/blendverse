import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  writeClientMock,
  removeClientMock,
  holdTabMock,
  releaseTabMock,
  reloadMock,
} = vi.hoisted(() => ({
  writeClientMock: vi.fn(),
  removeClientMock: vi.fn(),
  holdTabMock: vi.fn(),
  releaseTabMock: vi.fn(),
  reloadMock: vi.fn(),
}));

vi.mock('@app/Application/Helpers/persister', () => ({
  persistOptions: {
    persister: { writeClient: writeClientMock, removeClient: removeClientMock },
    buster: 'test',
  },
}));

vi.mock('@app/Application/Helpers/sessionTabs', () => ({
  holdTab: holdTabMock,
  releaseTab: releaseTabMock,
}));

type Mark = { id: string; userId: number | null };
const routes = { login: '/login', home: '/home' };

describe('Infrastructure session', () => {
  const listeners: Array<[EventTarget, string, EventListener]> = [];

  const setVisibility = (state: 'visible' | 'hidden') =>
    Object.defineProperty(document, 'visibilityState', {
      value: state,
      configurable: true,
    });

  /** Carga el módulo desde cero, con la marca (si hay) ya escrita, y registra los avisos. */
  const load = async (mark?: Mark) => {
    vi.resetModules();
    if (mark) localStorage.setItem('logged', JSON.stringify(mark));
    const service = await import('../session');
    const { queryClient } = await import('../queryClient');
    const helpers = await import('@app/Application/Helpers/session');
    service.registerSessionSync(routes);
    return { ...service, queryClient, helpers };
  };

  const otherTabWrites = (mark: Mark | null) => {
    if (mark) localStorage.setItem('logged', JSON.stringify(mark));
    else localStorage.removeItem('logged');
    window.dispatchEvent(new StorageEvent('storage', { key: 'logged' }));
  };

  beforeEach(() => {
    writeClientMock.mockResolvedValue(undefined);
    removeClientMock.mockResolvedValue(undefined);
    vi.stubGlobal('location', { reload: reloadMock });
    vi.spyOn(window.history, 'replaceState');
    setVisibility('visible');
    for (const target of [window, document]) {
      const original = target.addEventListener.bind(target);
      vi.spyOn(target, 'addEventListener').mockImplementation(
        (
          type: string,
          listener: EventListenerOrEventListenerObject,
          opts?: unknown,
        ) => {
          listeners.push([target, type, listener as EventListener]);
          original(type, listener, opts as boolean);
        },
      );
    }
  });

  afterEach(() => {
    for (const [target, type, listener] of listeners) {
      target.removeEventListener(type, listener);
    }
    listeners.length = 0;
    document.documentElement.style.visibility = '';
    vi.unstubAllGlobals();
  });

  describe('when another tab changes the session', () => {
    it('RN1: empties memory, goes to login and reloads once when the mark was deleted on a private screen', async () => {
      const { setPrivateScreen, queryClient } = await load({
        id: 'a',
        userId: 1,
      });
      queryClient.setQueryData(['x'], 1);
      setPrivateScreen(true);

      otherTabWrites(null);

      expect(queryClient.getQueryData(['x'])).toBeUndefined();
      expect(window.history.replaceState).toHaveBeenCalledWith(
        null,
        '',
        '#/login',
      );
      expect(reloadMock).toHaveBeenCalledTimes(1);
    });

    it('RN1: wasClosedElsewhere returns true only once after the mark was deleted', async () => {
      const { setPrivateScreen, wasClosedElsewhere } = await load({
        id: 'a',
        userId: 1,
      });
      setPrivateScreen(true);

      otherTabWrites(null);

      expect(wasClosedElsewhere()).toBe(true);
      expect(wasClosedElsewhere()).toBe(false);
    });

    it('F2-CU1: goes to home and reloads once when another user logged in, without the closed flag', async () => {
      const { setPrivateScreen, wasClosedElsewhere } = await load({
        id: 'a',
        userId: 1,
      });
      setPrivateScreen(true);

      otherTabWrites({ id: 'b', userId: 2 });

      expect(window.history.replaceState).toHaveBeenCalledWith(
        null,
        '',
        '#/home',
      );
      expect(reloadMock).toHaveBeenCalledTimes(1);
      expect(wasClosedElsewhere()).toBe(false);
    });

    it('RN3: does nothing when the mark is rewritten with the same session', async () => {
      const { setPrivateScreen, queryClient } = await load({
        id: 'a',
        userId: 1,
      });
      queryClient.setQueryData(['x'], 1);
      setPrivateScreen(true);

      otherTabWrites({ id: 'a', userId: 1 });

      expect(queryClient.getQueryData(['x'])).toBe(1);
      expect(reloadMock).not.toHaveBeenCalled();
    });

    it('empties memory but does not reload on a public screen', async () => {
      const { queryClient } = await load({ id: 'a', userId: 1 });
      queryClient.setQueryData(['x'], 1);

      otherTabWrites(null);

      expect(queryClient.getQueryData(['x'])).toBeUndefined();
      expect(reloadMock).not.toHaveBeenCalled();
    });

    it('F2-CU2: a discarded tab that reloads without session goes to login with the notice', async () => {
      const first = await load({ id: 'a', userId: 1 });
      first.setPrivateScreen(true);
      localStorage.removeItem('logged');

      const { setPrivateScreen, wasClosedElsewhere } = await load();
      setPrivateScreen(true);

      expect(reloadMock).toHaveBeenCalledTimes(1);
      expect(window.history.replaceState).toHaveBeenCalledWith(
        null,
        '',
        '#/login',
      );
      expect(wasClosedElsewhere()).toBe(true);
    });

    it('a private screen that never had a session goes to login without the notice', async () => {
      const { setPrivateScreen, wasClosedElsewhere } = await load();

      setPrivateScreen(true);

      expect(reloadMock).toHaveBeenCalledTimes(1);
      expect(wasClosedElsewhere()).toBe(false);
    });

    it('ignores storage events of other keys', async () => {
      const { setPrivateScreen } = await load({ id: 'a', userId: 1 });
      setPrivateScreen(true);
      localStorage.removeItem('logged');

      window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));

      expect(reloadMock).not.toHaveBeenCalled();
    });

    it('RN8: reloads once and writes nothing in localStorage with several notices in a row', async () => {
      const { setPrivateScreen } = await load({ id: 'a', userId: 1 });
      setPrivateScreen(true);
      localStorage.removeItem('logged');
      const setItem = vi.spyOn(Storage.prototype, 'setItem');
      const removeItem = vi.spyOn(Storage.prototype, 'removeItem');

      for (let i = 0; i < 3; i++) {
        window.dispatchEvent(new StorageEvent('storage', { key: 'logged' }));
      }

      expect(reloadMock).toHaveBeenCalledTimes(1);
      const touchedLocal = [
        ...setItem.mock.contexts,
        ...removeItem.mock.contexts,
      ].filter((context) => context === localStorage);
      expect(touchedLocal).toHaveLength(0);
    });
  });

  describe('RN4: tab that missed the notice', () => {
    const triggers: Array<[string, () => void]> = [
      ['focus', () => window.dispatchEvent(new Event('focus'))],
      ['pageshow', () => window.dispatchEvent(new Event('pageshow'))],
      [
        'visibilitychange to visible',
        () => document.dispatchEvent(new Event('visibilitychange')),
      ],
    ];

    it.each(triggers)('syncs on %s', async (_name, trigger) => {
      const { setPrivateScreen } = await load({ id: 'a', userId: 1 });
      setPrivateScreen(true);
      localStorage.removeItem('logged');

      trigger();

      expect(reloadMock).toHaveBeenCalledTimes(1);
    });

    it('does not sync on visibilitychange to hidden', async () => {
      const { setPrivateScreen } = await load({ id: 'a', userId: 1 });
      setPrivateScreen(true);
      localStorage.removeItem('logged');
      setVisibility('hidden');

      document.dispatchEvent(new Event('visibilitychange'));

      expect(reloadMock).not.toHaveBeenCalled();
    });
  });

  describe('openSession', () => {
    it('saves in IndexedDB before writing the mark', async () => {
      const { openSession } = await load();
      let markWhenSaving: string | null = 'not-called';
      writeClientMock.mockImplementation(async () => {
        markWhenSaving = localStorage.getItem('logged');
      });

      await openSession(1, () => {});

      expect(markWhenSaving).toBeNull();
      expect(localStorage.getItem('logged')).not.toBeNull();
    });

    it('empties the previous memory when another user logs in', async () => {
      const { openSession, queryClient } = await load({ id: 'a', userId: 1 });
      queryClient.setQueryData(['old'], 1);

      await openSession(2, () => queryClient.setQueryData(['new'], 2));

      expect(queryClient.getQueryData(['old'])).toBeUndefined();
      expect(queryClient.getQueryData(['new'])).toBe(2);
    });

    it('a component that was reading the user sees the new one, not the previous', async () => {
      const { openSession, queryClient } = await load({ id: 'a', userId: 1 });
      const { QueryObserver } = await import('@tanstack/react-query');
      queryClient.setQueryData(['dataUser'], 'Ana');
      const seen: unknown[] = [];
      const observer = new QueryObserver(queryClient, {
        queryKey: ['dataUser'],
        enabled: false,
      });
      const unsubscribe = observer.subscribe(({ data }) => seen.push(data));

      await openSession(2, () =>
        queryClient.setQueryData(['dataUser'], 'Beto'),
      );

      await vi.waitFor(() => expect(seen).toContain('Beto'));
      expect(observer.getCurrentResult().data).toBe('Beto');
      unsubscribe();
    });

    it('asks again for what is on screen and was emptied, with the new session', async () => {
      const { openSession, queryClient } = await load({ id: 'a', userId: 1 });
      const { QueryObserver } = await import('@tanstack/react-query');
      const queryFn = vi.fn().mockResolvedValue('tema');
      const observer = new QueryObserver(queryClient, {
        queryKey: ['theme'],
        queryFn,
      });
      const unsubscribe = observer.subscribe(() => undefined);
      await vi.waitFor(() =>
        expect(observer.getCurrentResult().data).toBe('tema'),
      );

      await openSession(2, () => undefined);

      await vi.waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2));
      unsubscribe();
    });

    it('keeps the memory when the same user logs in', async () => {
      const { openSession, queryClient } = await load({ id: 'a', userId: 1 });
      queryClient.setQueryData(['old'], 1);

      await openSession(1, () => {});

      expect(queryClient.getQueryData(['old'])).toBe(1);
      expect(JSON.parse(localStorage.getItem('logged')!).id).toBe('a');
    });

    it('goes on and writes the mark when IndexedDB fails', async () => {
      const { openSession } = await load();
      writeClientMock.mockRejectedValue(new Error('idb'));

      await expect(openSession(1, () => {})).resolves.toBeUndefined();

      expect(localStorage.getItem('logged')).not.toBeNull();
    });
  });

  describe('closeSessionAndReload', () => {
    it('deletes mark, memory and saved data and reloads once', async () => {
      const { closeSessionAndReload, queryClient, helpers } = await load({
        id: 'a',
        userId: 1,
      });
      queryClient.setQueryData(['x'], 1);

      await closeSessionAndReload();

      expect(localStorage.getItem('logged')).toBeNull();
      expect(queryClient.getQueryData(['x'])).toBeUndefined();
      expect(helpers.getDataSession()).toBeNull();
      expect(removeClientMock).toHaveBeenCalledTimes(1);
      expect(reloadMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('setPrivateScreen', () => {
    it('holds the tab lock of the current session when true', async () => {
      const { setPrivateScreen } = await load({ id: 'a', userId: 1 });

      setPrivateScreen(true);

      expect(holdTabMock).toHaveBeenCalledWith('a');
    });

    it('releases the tab lock when false', async () => {
      const { setPrivateScreen } = await load({ id: 'a', userId: 1 });
      setPrivateScreen(true);

      setPrivateScreen(false);

      expect(releaseTabMock).toHaveBeenCalledTimes(1);
    });
  });
});
