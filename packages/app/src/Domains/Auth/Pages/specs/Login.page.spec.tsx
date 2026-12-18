import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLoginGate } from '../../Hooks/useLoginGate';
import { LoginPage } from '../Login.page';

vi.mock('../../Hooks/useLoginGate', () => ({
  useLoginGate: vi.fn(),
}));

vi.mock('@app/Application', () => ({
  Spinner: () => <div>spinner</div>,
}));

vi.mock('../../Components', () => ({
  AuthPageLayout: ({
    title,
    left,
    background,
    children,
  }: {
    title: string;
    left: React.ReactNode;
    background: string;
    children: React.ReactNode;
  }) => (
    <div data-testid="auth-layout" data-background={background}>
      <h1>{title}</h1>
      <div>{left}</div>
      {children}
    </div>
  ),
  LeftContentPage: ({
    title,
    subtitle,
  }: {
    title: string;
    subtitle: string;
  }) => <div>{title + ' - ' + subtitle}</div>,
  LoginForm: () => <div>login-form</div>,
}));

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLoginGate).mockReturnValue({ isChecking: false });
  });

  it('renders the layout and the login form when not checking', () => {
    render(<LoginPage />);

    expect(screen.getByTestId('auth-layout')).toHaveAttribute(
      'data-background',
      '/images/login.png',
    );
    expect(screen.getByText('Iniciar sesión')).toBeDefined();
    expect(screen.getByText('MacroGest - Macrosistemas')).toBeDefined();
    expect(screen.getByText('login-form')).toBeDefined();
    expect(screen.queryByText('spinner')).toBeNull();
  });

  it('renders the spinner and not the form while checking the session', () => {
    vi.mocked(useLoginGate).mockReturnValue({ isChecking: true });

    render(<LoginPage />);

    expect(screen.getByText('spinner')).toBeDefined();
    expect(screen.queryByText('login-form')).toBeNull();
  });
});
