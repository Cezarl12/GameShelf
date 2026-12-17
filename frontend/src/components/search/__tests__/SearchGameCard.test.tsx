import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import SearchGameCard from '../SearchGameCard';
import type { RawgSearchResult } from '../../../types/game';

const sampleGame: RawgSearchResult = {
  rawgId: 3328,
  title: 'The Witcher 3: Wild Hunt',
  coverUrl: 'https://example.com/witcher3.jpg',
  platforms: ['PC', 'PlayStation 5', 'Xbox One', 'Nintendo Switch'],
  releaseYear: 2015,
  genres: ['Action', 'RPG'],
};

describe('SearchGameCard', () => {
  it('permite selectarea statusului inițial și apelează onAdd', async () => {
    const user = userEvent.setup();
    const handleAdd = vi.fn();
    const handleDetails = vi.fn();

    render(
      <MemoryRouter>
        <SearchGameCard
          game={sampleGame}
          isAdding={false}
          onAdd={handleAdd}
          onViewDetails={handleDetails}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('The Witcher 3: Wild Hunt')).toBeInTheDocument();
    expect(screen.getByText('2015')).toBeInTheDocument();
    expect(screen.getByText('RPG')).toBeInTheDocument();

    const select = screen.getByLabelText(
      /Status inițial pentru The Witcher 3: Wild Hunt/i
    );
    await user.selectOptions(select, 'COMPLETED');
    await user.click(screen.getByRole('button', { name: '+ Adaugă' }));

    expect(handleAdd).toHaveBeenCalledTimes(1);
    expect(handleAdd).toHaveBeenCalledWith(sampleGame, 'COMPLETED');
  });

  it('afișează starea „În bibliotecă” când jocul este deja adăugat', () => {
    render(
      <MemoryRouter>
        <SearchGameCard
          game={sampleGame}
          libraryStatus="PLAYING"
          isAdding={false}
          onAdd={vi.fn()}
          onViewDetails={vi.fn()}
        />
      </MemoryRouter>
    );

    const addedButton = screen.getByRole('button', { name: /În bibliotecă/i });
    expect(addedButton).toBeDisabled();
    expect(screen.getByText(/În desfășurare/i)).toBeInTheDocument();
  });
});
