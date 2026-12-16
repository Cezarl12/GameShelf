import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import GameDetailsPage from '../GameDetailsPage';
import { gamesService } from '../../services/gamesService';
import { libraryService } from '../../services/libraryService';
import type { GameReviewsResponse, RawgGameDetails } from '../../types/game';

vi.mock('../../services/gamesService', () => ({
  gamesService: {
    getGameDetails: vi.fn(),
    getGameReviews: vi.fn(),
  },
}));

vi.mock('../../services/libraryService', () => ({
  libraryService: {
    getLibrary: vi.fn(),
    addGame: vi.fn(),
    updateGame: vi.fn(),
    deleteGame: vi.fn(),
  },
}));

const sampleDetails: RawgGameDetails = {
  rawgId: 3498,
  title: 'Grand Theft Auto V',
  coverUrl: 'https://example.com/gtav.jpg',
  platforms: ['PC', 'PlayStation 5'],
  releaseYear: 2013,
  genres: ['Action', 'Adventure'],
  description: 'Un joc open-world clasic.',
  metacritic: 96,
};

function renderPage(path = '/games/3498') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/games/:rawgId" element={<GameDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('GameDetailsPage', () => {
  beforeEach(() => {
    vi.mocked(gamesService.getGameDetails).mockResolvedValue(sampleDetails);
    vi.mocked(libraryService.getLibrary).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
    });
  });

  it('afișează lista cu recenzii, nota medie și marcajul „Recenzia ta”', async () => {
    const reviewsResponse: GameReviewsResponse = {
      game: {
        rawgId: 3498,
        title: 'Grand Theft Auto V',
        coverUrl: 'https://example.com/gtav.jpg',
      },
      summary: {
        averageRating: 8.5,
        ratingsCount: 2,
        reviewsCount: 2,
      },
      items: [
        {
          id: 'rev-1',
          username: 'cezar',
          avatarUrl: null,
          rating: 9,
          review: 'Poveste excelentă și grafică bună.',
          status: 'COMPLETED',
          updatedAt: '2026-12-14T10:00:00Z',
          isMine: true,
        },
        {
          id: 'rev-2',
          username: 'andrei',
          avatarUrl: null,
          rating: 8,
          review: 'Foarte bun în multiplayer.',
          status: 'PLAYING',
          updatedAt: '2026-12-13T10:00:00Z',
          isMine: false,
        },
      ],
      total: 2,
      page: 1,
      limit: 10,
    };

    vi.mocked(gamesService.getGameReviews).mockResolvedValueOnce(
      reviewsResponse
    );

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Grand Theft Auto V' })
    ).toBeInTheDocument();
    expect(screen.getByText('8.5 / 10')).toBeInTheDocument();
    expect(screen.getByText('2 note')).toBeInTheDocument();
    expect(screen.getByText('cezar')).toBeInTheDocument();
    expect(screen.getByText('andrei')).toBeInTheDocument();
    expect(screen.getByText('Recenzia ta')).toBeInTheDocument();
    expect(
      screen.getByText('Poveste excelentă și grafică bună.')
    ).toBeInTheDocument();
    expect(screen.getByText('Foarte bun în multiplayer.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Adaugă în bibliotecă' })
    ).toBeInTheDocument();
  });

  it('afișează starea goală când nu există recenzii pentru joc', async () => {
    vi.mocked(gamesService.getGameReviews).mockResolvedValueOnce({
      game: {
        rawgId: 3498,
        title: 'Grand Theft Auto V',
        coverUrl: null,
      },
      summary: {
        averageRating: null,
        ratingsCount: 0,
        reviewsCount: 0,
      },
      items: [],
      total: 0,
      page: 1,
      limit: 10,
    });

    renderPage();

    expect(
      await screen.findByText('Încă nu există recenzii pentru acest joc.')
    ).toBeInTheDocument();
  });

  it('încarcă pagina următoare de recenzii la click pe „Încarcă mai multe”', async () => {
    const user = userEvent.setup();

    vi.mocked(gamesService.getGameReviews)
      .mockResolvedValueOnce({
        game: {
          rawgId: 3498,
          title: 'Grand Theft Auto V',
          coverUrl: null,
        },
        summary: {
          averageRating: 9,
          ratingsCount: 2,
          reviewsCount: 2,
        },
        items: [
          {
            id: 'rev-1',
            username: 'andrei',
            avatarUrl: null,
            rating: 9,
            review: 'Prima recenzie.',
            status: 'COMPLETED',
            updatedAt: '2026-12-14T10:00:00Z',
            isMine: false,
          },
        ],
        total: 2,
        page: 1,
        limit: 10,
      })
      .mockResolvedValueOnce({
        game: {
          rawgId: 3498,
          title: 'Grand Theft Auto V',
          coverUrl: null,
        },
        summary: {
          averageRating: 9,
          ratingsCount: 2,
          reviewsCount: 2,
        },
        items: [
          {
            id: 'rev-2',
            username: 'bogdan',
            avatarUrl: null,
            rating: 9,
            review: 'A doua recenzie.',
            status: 'PLAYING',
            updatedAt: '2026-12-12T10:00:00Z',
            isMine: false,
          },
        ],
        total: 2,
        page: 2,
        limit: 10,
      });

    renderPage();

    expect(await screen.findByText('Prima recenzie.')).toBeInTheDocument();

    const loadMoreBtn = screen.getByRole('button', {
      name: 'Încarcă mai multe',
    });
    await user.click(loadMoreBtn);

    expect(await screen.findByText('A doua recenzie.')).toBeInTheDocument();
    expect(gamesService.getGameReviews).toHaveBeenCalledWith(3498, 2, 10);
  });
});
