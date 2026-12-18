import { render } from '@testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
  type MutationFunctionContext,
} from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAIN_ROUTE } from '@app/Domains/Main';
import { AuthService } from '../../Auth.service';
import { useLoginUser } from '../useLoginUser';

const {
  navigateMock,
  openSessionMock,
  setQueryDataMock,
  toastErrorMock,
  useMutationMock,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  openSessionMock: vi.fn(),
  setQueryDataMock: vi.fn(),
  toastErrorMock: vi.fn(),
  useMutationMock: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual =
    await vi.importActual<typeof import('react-router-dom')>(
      'react-router-dom',
    );

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('sonner', () => ({
  toast: {
    error: toastErrorMock,
  },
}));

vi.mock('@app/Infrastructure/Services/session', () => ({
  openSession: openSessionMock,
}));

vi.mock('@app/Application/Hooks/useGlobalStore', () => ({
  useGlobalStore: vi.fn(() => ({
    setQueryData: setQueryDataMock,
  })),
}));

vi.mock('../../Auth.service', () => ({
  AuthService: {
    login: {
      useMutation: useMutationMock,
    },
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: 0 }, mutations: { retry: 0 } },
  });
  const TestWrapper = ({ children }: { children: React.ReactNode }) => {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  };
  return TestWrapper;
};

const Harness = () => {
  useLoginUser();
  return null;
};

type TLoginMutationOptions = NonNullable<
  Parameters<typeof AuthService.login.useMutation>[0]
>;

const loginVariables = {
  mail: 'john@example.com',
  password: 'password123',
};

const mutationContext: MutationFunctionContext = {
  client: new QueryClient(),
  meta: undefined,
};

const user = {
  id: 1,
  ownerId: 10,
  name: 'John',
  mail: 'john@example.com',
  rol: 'Full Admin',
  theme: 1,
};

const getOptions = () =>
  vi.mocked(AuthService.login.useMutation).mock
    .calls[0][0] as TLoginMutationOptions;

describe('useLoginUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useMutationMock.mockImplementation((options: unknown) => options);
    openSessionMock.mockResolvedValue(undefined);
  });

  it('opens the session with the user id and a seed that stores dataUser', async () => {
    render(<Harness />, { wrapper: createWrapper() });

    await getOptions().onSuccess?.(
      user,
      loginVariables,
      undefined,
      mutationContext,
    );

    expect(openSessionMock).toHaveBeenCalledTimes(1);
    expect(openSessionMock.mock.calls[0][0]).toBe(1);
    expect(setQueryDataMock).not.toHaveBeenCalled();

    const seed = openSessionMock.mock.calls[0][1] as () => void;
    seed();

    expect(setQueryDataMock).toHaveBeenCalledWith(user);
  });

  it('navigates to the main route only after openSession finished', async () => {
    let finish: () => void = () => {};
    openSessionMock.mockReturnValue(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    render(<Harness />, { wrapper: createWrapper() });

    const pending = getOptions().onSuccess?.(
      user,
      loginVariables,
      undefined,
      mutationContext,
    );

    expect(navigateMock).not.toHaveBeenCalled();

    finish();
    await pending;

    expect(navigateMock).toHaveBeenCalledWith(MAIN_ROUTE);
  });

  it('opens the session with null when the user has no id', async () => {
    render(<Harness />, { wrapper: createWrapper() });

    await getOptions().onSuccess?.(
      { ...user, id: undefined } as never,
      loginVariables,
      undefined,
      mutationContext,
    );

    expect(openSessionMock.mock.calls[0][0]).toBeNull();
  });

  it('shows the login error without opening a session or navigating', () => {
    render(<Harness />, { wrapper: createWrapper() });

    getOptions().onError?.(
      new Error('Credenciales inválidas') as never,
      loginVariables,
      undefined,
      mutationContext,
    );

    expect(toastErrorMock).toHaveBeenCalledWith('Credenciales inválidas');
    expect(openSessionMock).not.toHaveBeenCalled();
    expect(setQueryDataMock).not.toHaveBeenCalled();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
