import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SearchPage from '../SearchPage';
import { gamesService } from '../../services/gamesService';
import { libraryService } from '../../services/libraryService';
import type { RawgSearchResult } from '../../types/game';

vi.mock('../../services/gamesService', () => ({
  gamesService: {
    searchGames: vi.fn(),
    getGameDetails: vi.fn(),
  },
}));

vi.mock('../../services/libraryService', () => ({
  libraryService: {
    getLibrary: vi.fn(),
    addGame: vi.fn(),
  },
}));

const mockResults: RawgSearchResult[] = [
  {
    rawgId: 3328,
    title: 'The Witcher 3: Wild Hunt',
    coverUrl: null,
    platforms: ['PC', 'PlayStation 5'],
    releaseYear: 2015,
    genres: ['RPG'],
  },
];

describe('SearchPage', () => {
  beforeEach(() => {
    vi.mocked(libraryService.getLibrary).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
    });
    vi.mocked(gamesService.searchGames).mockResolvedValue(mockResults);
    vi.mocked(libraryService.addGame).mockResolvedValue({
      id: 'new-1',
      user_id: 'u1',
      game_id: 'g1',
      status: 'WANT_TO_PLAY',
      rating: null,
      review: null,
      added_at: '2026-12-02T10:00:00.000Z',
      updated_at: '2026-12-02T10:00:00.000Z',
      game: {
        id: 'g1',
        rawg_id: 3328,
        title: 'The Witcher 3: Wild Hunt',
        cover_url: null,
        platform: 'PC, PlayStation 5',
        release_year: 2015,
        genres: 'RPG',
      },
    });
  });

  it('caută jocuri prin gamesService și afișează rezultatele', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <SearchPage />
      </MemoryRouter>
    );

    const input = screen.getByLabelText('Caută un joc după titlu');
    await user.type(input, 'Witcher');
    await user.click(screen.getByRole('button', { name: 'Caută' }));

    expect(
      await screen.findByText('The Witcher 3: Wild Hunt')
    ).toBeInTheDocument();
    expect(gamesService.searchGames).toHaveBeenCalledWith('Witcher');
  });

  it('adaugă un joc în bibliotecă și afișează mesajul de confirmare', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <SearchPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'The Witcher 3' }));

    expect(
      await screen.findByText('The Witcher 3: Wild Hunt')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Adaugă' }));

    expect(libraryService.addGame).toHaveBeenCalledWith(3328, 'WANT_TO_PLAY');
    expect(
      await screen.findByText(/a fost adăugat în bibliotecă/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /În bibliotecă/i })
    ).toBeDisabled();
  });
});
