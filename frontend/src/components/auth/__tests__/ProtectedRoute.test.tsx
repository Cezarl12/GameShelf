import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ProtectedRoute from '../ProtectedRoute';

const mockUseAuth = vi.fn();

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

describe('ProtectedRoute', () => {
  it('afișează indicatorul de încărcare când isLoading este true', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: true,
    });

    render(
      <MemoryRouter initialEntries={['/library']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/library" element={<div>Biblioteca protejată</div>} />
          </Route>
          <Route path="/login" element={<div>Pagina Login</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Se verifică sesiunea...')).toBeInTheDocument();
    expect(screen.queryByText('Biblioteca protejată')).not.toBeInTheDocument();
  });

  it('redirecționează către /login când utilizatorul nu este autentificat', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={['/library']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/library" element={<div>Biblioteca protejată</div>} />
          </Route>
          <Route path="/login" element={<div>Pagina Login</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Pagina Login')).toBeInTheDocument();
    expect(screen.queryByText('Biblioteca protejată')).not.toBeInTheDocument();
  });

  it('randează ruta protejată când utilizatorul este autentificat', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={['/library']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/library" element={<div>Biblioteca protejată</div>} />
          </Route>
          <Route path="/login" element={<div>Pagina Login</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Biblioteca protejată')).toBeInTheDocument();
  });
});
