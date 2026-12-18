import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LogoutButton } from '../LogoutButton';

const { useLogoutMock, logoutMock } = vi.hoisted(() => ({
  useLogoutMock: vi.fn(),
  logoutMock: vi.fn(),
}));

vi.mock('../../Hooks/useLogout', () => ({
  useLogout: useLogoutMock,
}));

describe('LogoutButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useLogoutMock.mockReturnValue({ logout: logoutMock, isPending: false });
  });

  it('renders a button named Salir', () => {
    render(<LogoutButton />);

    expect(screen.getByRole('button', { name: 'Salir' })).toBeEnabled();
  });

  it('calls logout when clicked', () => {
    render(<LogoutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Salir' }));

    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it('is disabled while the logout is pending', () => {
    useLogoutMock.mockReturnValue({ logout: logoutMock, isPending: true });
    render(<LogoutButton />);

    const button = screen.getByRole('button', { name: 'Salir' });
    expect(button).toBeDisabled();

    fireEvent.click(button);
    expect(logoutMock).not.toHaveBeenCalled();
  });
});
