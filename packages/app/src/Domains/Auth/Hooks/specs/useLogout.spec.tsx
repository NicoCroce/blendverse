import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../Auth.service';
import { useLogout } from '../useLogout';

const {
  mutateMock,
  useMutationMock,
  closeSessionAndReloadMock,
  toastErrorMock,
} = vi.hoisted(() => ({
  mutateMock: vi.fn(),
  useMutationMock: vi.fn(),
  closeSessionAndReloadMock: vi.fn(),
  toastErrorMock: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: { error: toastErrorMock },
}));

vi.mock('@app/Infrastructure/Services/session', () => ({
  closeSessionAndReload: closeSessionAndReloadMock,
}));

vi.mock('../../Auth.service', () => ({
  AuthService: {
    logout: { useMutation: useMutationMock },
  },
}));

type TLogoutOptions = {
  onSuccess: () => void;
  onError: () => void;
};

const getOptions = () =>
  vi.mocked(AuthService.logout.useMutation).mock
    .calls[0][0] as unknown as TLogoutOptions;

describe('useLogout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useMutationMock.mockReturnValue({ mutate: mutateMock, isPending: false });
  });

  it('does nothing just by mounting', () => {
    renderHook(() => useLogout());

    expect(mutateMock).not.toHaveBeenCalled();
    expect(closeSessionAndReloadMock).not.toHaveBeenCalled();
    expect(toastErrorMock).not.toHaveBeenCalled();
  });

  it('calls auth.logout when logout is invoked', () => {
    const { result } = renderHook(() => useLogout());

    act(() => result.current.logout());

    expect(mutateMock).toHaveBeenCalledTimes(1);
  });

  it('closes the session and reloads after the server confirms', () => {
    renderHook(() => useLogout());

    getOptions().onSuccess();

    expect(closeSessionAndReloadMock).toHaveBeenCalledTimes(1);
  });

  it('RN6: shows an error and closes nothing when the server fails', () => {
    renderHook(() => useLogout());

    getOptions().onError();

    expect(toastErrorMock).toHaveBeenCalledWith(
      'No se pudo cerrar la sesión. Revisá la conexión.',
    );
    expect(closeSessionAndReloadMock).not.toHaveBeenCalled();
  });

  it('exposes isPending from the mutation', () => {
    useMutationMock.mockReturnValue({ mutate: mutateMock, isPending: true });
    const { result } = renderHook(() => useLogout());

    expect(result.current.isPending).toBe(true);
  });
});
