import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from '../LoginPage';

const mockLogin = vi.fn();
const mockUseAuth = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('LoginPage', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      login: mockLogin,
    });
  });

  it('afișează erori de validare la trimiterea formularului gol sau invalid', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /autentificare/i }));

    expect(
      screen.getByText('Adresa de email este obligatorie.')
    ).toBeInTheDocument();
    expect(screen.getByText('Parola este obligatorie.')).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it('apelează login cu credențialele introduse și afișează eroarea serverului la eșec', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce(new Error('Invalid credentials'));

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Email'), 'cezar@example.com');
    await user.type(screen.getByLabelText('Parolă'), 'parola123');
    await user.click(screen.getByRole('button', { name: /autentificare/i }));

    expect(mockLogin).toHaveBeenCalledTimes(1);
    expect(mockLogin).toHaveBeenCalledWith({
      email: 'cezar@example.com',
      password: 'parola123',
    });

    expect(
      await screen.findByText('Autentificarea a eșuat. Verifică datele.')
    ).toBeInTheDocument();
  });
});
