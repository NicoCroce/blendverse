import { StrictMode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { TRPCClientError } from '@trpc/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAIN_ROUTE } from '@app/Domains/Main';
import { useLoginGate } from '../useLoginGate';

const {
  navigateMock,
  isLoggedMock,
  readSessionMock,
  isUsedByOtherTabMock,
  queryMock,
  logoutMock,
  closeSessionMock,
  closeSessionAndReloadMock,
  wasClosedElsewhereMock,
  toastInfoMock,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  isLoggedMock: vi.fn(),
  readSessionMock: vi.fn(),
  isUsedByOtherTabMock: vi.fn(),
  queryMock: vi.fn(),
  logoutMock: vi.fn(),
  closeSessionMock: vi.fn(),
  closeSessionAndReloadMock: vi.fn(),
  wasClosedElsewhereMock: vi.fn(),
  toastInfoMock: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('sonner', () => ({
  toast: { info: toastInfoMock },
}));

vi.mock('@app/Domains/Main', () => ({
  MAIN_ROUTE: '/main',
}));

vi.mock('@app/Application/Helpers/session', () => ({
  isLogged: isLoggedMock,
  readSession: readSessionMock,
}));

vi.mock('@app/Application/Helpers/sessionTabs', () => ({
  isUsedByOtherTab: isUsedByOtherTabMock,
}));

vi.mock('../../Auth.service', () => ({
  requestSessionCheck: queryMock,
  requestLogout: logoutMock,
}));

vi.mock('@app/Infrastructure/Services/session', () => ({
  closeSession: closeSessionMock,
  closeSessionAndReload: closeSessionAndReloadMock,
  wasClosedElsewhere: wasClosedElsewhereMock,
}));

const serverError = (httpStatus: number) =>
  Object.assign(new TRPCClientError('error'), { data: { httpStatus } });

describe('useLoginGate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    isLoggedMock.mockReturnValue(true);
    readSessionMock.mockReturnValue({ id: 'abc', userId: 1 });
    isUsedByOtherTabMock.mockResolvedValue(true);
    queryMock.mockResolvedValue([]);
    logoutMock.mockResolvedValue(undefined);
    wasClosedElsewhereMock.mockReturnValue(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is not checking and makes no calls when there is no session', () => {
    isLoggedMock.mockReturnValue(false);
    readSessionMock.mockReturnValue(null);

    const { result } = renderHook(() => useLoginGate());

    expect(result.current.isChecking).toBe(false);
    expect(isUsedByOtherTabMock).not.toHaveBeenCalled();
    expect(queryMock).not.toHaveBeenCalled();
    expect(logoutMock).not.toHaveBeenCalled();
    expect(closeSessionMock).not.toHaveBeenCalled();
    expect(closeSessionAndReloadMock).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('F3-CU1: enters the main route with replace when another tab uses the session and the server is OK', async () => {
    const { result } = renderHook(() => useLoginGate());

    expect(result.current.isChecking).toBe(true);
    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith(MAIN_ROUTE, { replace: true }),
    );
    expect(isUsedByOtherTabMock).toHaveBeenCalledWith('abc');
    expect(logoutMock).not.toHaveBeenCalled();
    expect(closeSessionAndReloadMock).not.toHaveBeenCalled();
  });

  it.each([403, 404])(
    'F3-CU1: also enters when the server answers %i (not an invalid session)',
    async (status) => {
      queryMock.mockRejectedValue(serverError(status));

      renderHook(() => useLoginGate());

      await waitFor(() =>
        expect(navigateMock).toHaveBeenCalledWith(MAIN_ROUTE, {
          replace: true,
        }),
      );
      expect(closeSessionMock).not.toHaveBeenCalled();
    },
  );

  it('F3-CU3: closes the session and shows the login when the server answers 401', async () => {
    queryMock.mockRejectedValue(serverError(401));

    const { result } = renderHook(() => useLoginGate());

    await waitFor(() => expect(result.current.isChecking).toBe(false));
    expect(closeSessionMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).not.toHaveBeenCalled();
    expect(logoutMock).not.toHaveBeenCalled();
  });

  it('F3-CU3: shows the login without closing anything when the server fails', async () => {
    queryMock.mockRejectedValue(serverError(500));

    const { result } = renderHook(() => useLoginGate());

    await waitFor(() => expect(result.current.isChecking).toBe(false));
    expect(closeSessionMock).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it.each([
    ['closed', null],
    ['opened by another user', { id: 'xyz', userId: 2 }],
  ])(
    'F3-CU1: does not enter if the session was %s while checking',
    async (_case, current) => {
      queryMock.mockImplementation(async () => {
        readSessionMock.mockReturnValue(current);
      });

      const { result } = renderHook(() => useLoginGate());

      await waitFor(() => expect(result.current.isChecking).toBe(false));
      expect(navigateMock).not.toHaveBeenCalled();
      expect(closeSessionMock).not.toHaveBeenCalled();
    },
  );

  it('F3-CU2: does not close the session of who entered while logging out', async () => {
    isUsedByOtherTabMock.mockResolvedValue(false);
    logoutMock.mockImplementation(async () => {
      readSessionMock.mockReturnValue({ id: 'xyz', userId: 2 });
    });

    const { result } = renderHook(() => useLoginGate());

    await waitFor(() => expect(result.current.isChecking).toBe(false));
    expect(closeSessionAndReloadMock).not.toHaveBeenCalled();
  });

  it('F3-CU3: shows the login without closing anything on a network error', async () => {
    queryMock.mockRejectedValue(new TRPCClientError('Failed to fetch'));

    const { result } = renderHook(() => useLoginGate());

    await waitFor(() => expect(result.current.isChecking).toBe(false));
    expect(closeSessionMock).not.toHaveBeenCalled();
    expect(closeSessionAndReloadMock).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('F3-CU2: logs out on the server and reloads when no other tab uses the session', async () => {
    isUsedByOtherTabMock.mockResolvedValue(false);

    renderHook(() => useLoginGate());

    await waitFor(() =>
      expect(closeSessionAndReloadMock).toHaveBeenCalledTimes(1),
    );
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(queryMock).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('F3-CU2: shows the login without closing when the logout fails', async () => {
    isUsedByOtherTabMock.mockResolvedValue(false);
    logoutMock.mockRejectedValue(new Error('network'));

    const { result } = renderHook(() => useLoginGate());

    await waitFor(() => expect(result.current.isChecking).toBe(false));
    expect(closeSessionAndReloadMock).not.toHaveBeenCalled();
    expect(closeSessionMock).not.toHaveBeenCalled();
  });

  it('F1-CU2: shows the toast when the session was closed in another tab', async () => {
    isLoggedMock.mockReturnValue(false);
    readSessionMock.mockReturnValue(null);
    wasClosedElsewhereMock.mockReturnValue(true);

    renderHook(() => useLoginGate());

    await waitFor(() =>
      expect(toastInfoMock).toHaveBeenCalledWith(
        'Se cerró la sesión en otra pestaña',
      ),
    );
  });

  it('F1-CU2: does not show the toast when it was not closed elsewhere', async () => {
    isLoggedMock.mockReturnValue(false);
    readSessionMock.mockReturnValue(null);

    renderHook(() => useLoginGate());
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(toastInfoMock).not.toHaveBeenCalled();
  });

  it('runs only once in StrictMode', async () => {
    isUsedByOtherTabMock.mockResolvedValue(false);
    wasClosedElsewhereMock.mockReturnValue(true);

    renderHook(() => useLoginGate(), { wrapper: StrictMode });

    await waitFor(() =>
      expect(closeSessionAndReloadMock).toHaveBeenCalledTimes(1),
    );
    await waitFor(() => expect(toastInfoMock).toHaveBeenCalledTimes(1));
    expect(wasClosedElsewhereMock).toHaveBeenCalledTimes(1);
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });
});
