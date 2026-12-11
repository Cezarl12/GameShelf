import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import GameCard from '../GameCard';
import type { LibraryItem } from '../../../types/library';

const sampleItem: LibraryItem = {
  id: 'lib-1',
  user_id: 'user-1',
  game_id: 'game-1',
  status: 'PLAYING',
  rating: 9,
  review: 'Un RPG excelent cu lume deschisă.',
  added_at: '2026-11-01T10:00:00.000Z',
  updated_at: '2026-11-02T10:00:00.000Z',
  game: {
    id: 'game-1',
    rawg_id: 3498,
    title: 'Elden Ring',
    cover_url: 'https://example.com/elden-ring.jpg',
    platform: 'PC, PlayStation 5, Xbox Series S/X',
    release_year: 2022,
    genres: 'Action, RPG',
  },
};

describe('GameCard', () => {
  it('randează detaliile jocului în modul grid', () => {
    render(<GameCard item={sampleItem} viewMode="grid" />);

    expect(screen.getByText('Elden Ring')).toBeInTheDocument();
    expect(screen.getByText('În desfășurare')).toBeInTheDocument();
    expect(screen.getByText('9/10')).toBeInTheDocument();
    expect(screen.getByText('2022')).toBeInTheDocument();
    expect(screen.getByText('Action, RPG')).toBeInTheDocument();
    expect(
      screen.getByText('„Un RPG excelent cu lume deschisă.”')
    ).toBeInTheDocument();
  });

  it('apelează onSelect cu item-ul la click pe card', async () => {
    const user = userEvent.setup();
    const handleSelect = vi.fn();

    render(<GameCard item={sampleItem} onSelect={handleSelect} />);

    await user.click(screen.getByText('Elden Ring'));
    expect(handleSelect).toHaveBeenCalledTimes(1);
    expect(handleSelect).toHaveBeenCalledWith(sampleItem);
  });

  it('randează corect în modul list când jocul nu are notă', () => {
    const unratedItem: LibraryItem = {
      ...sampleItem,
      status: 'WANT_TO_PLAY',
      rating: null,
      review: null,
    };

    render(<GameCard item={unratedItem} viewMode="list" />);

    expect(screen.getByText('Elden Ring')).toBeInTheDocument();
    expect(screen.getByText('De jucat')).toBeInTheDocument();
    expect(screen.getByText('★ —')).toBeInTheDocument();
  });
});
