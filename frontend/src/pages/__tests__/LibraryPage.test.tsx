import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LibraryPage from '../LibraryPage';
import { libraryService } from '../../services/libraryService';
import type { LibraryItem, ProfileStats } from '../../types/library';

vi.mock('../../services/libraryService', () => ({
  libraryService: {
    getLibrary: vi.fn(),
    getStats: vi.fn(),
  },
}));

const mockItems: LibraryItem[] = [
  {
    id: 'item-1',
    user_id: 'u1',
    game_id: 'g1',
    status: 'PLAYING',
    rating: 9,
    review: null,
    added_at: '2026-11-10T10:00:00.000Z',
    updated_at: '2026-11-10T10:00:00.000Z',
    game: {
      id: 'g1',
      rawg_id: 101,
      title: 'Hades',
      cover_url: null,
      platform: 'PC',
      release_year: 2020,
      genres: 'Action, Indie',
    },
  },
  {
    id: 'item-2',
    user_id: 'u1',
    game_id: 'g2',
    status: 'COMPLETED',
    rating: 10,
    review: 'Capodoperă',
    added_at: '2026-11-11T10:00:00.000Z',
    updated_at: '2026-11-11T10:00:00.000Z',
    game: {
      id: 'g2',
      rawg_id: 102,
      title: 'Hollow Knight',
      cover_url: null,
      platform: 'PC, Nintendo Switch',
      release_year: 2017,
      genres: 'Metroidvania',
    },
  },
];

const mockStats: ProfileStats = {
  totalGames: 2,
  byStatus: {
    WANT_TO_PLAY: 0,
    PLAYING: 1,
    COMPLETED: 1,
  },
  averageRating: 9.5,
};

describe('LibraryPage', () => {
  beforeEach(() => {
    vi.mocked(libraryService.getLibrary).mockResolvedValue({
      items: mockItems,
      total: 2,
      page: 1,
    });
    vi.mocked(libraryService.getStats).mockResolvedValue(mockStats);
  });

  it('încarcă și afișează jocurile din bibliotecă și statisticile', async () => {
    render(
      <MemoryRouter>
        <LibraryPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: 'Hades' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Hollow Knight' })
    ).toBeInTheDocument();
    expect(screen.getByText('9.5 / 10')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
  });

  it('filtrează local jocurile după căutare și afișează empty state când nu găsește nimic', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <LibraryPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: 'Hades' })
    ).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Caută în bibliotecă');
    await user.type(searchInput, 'Hollow');

    expect(
      screen.getByRole('heading', { name: 'Hollow Knight' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Hades' })
    ).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'JocInexistentXYZ');

    expect(
      screen.getByText('Niciun joc nu corespunde filtrelor')
    ).toBeInTheDocument();
  });
});
