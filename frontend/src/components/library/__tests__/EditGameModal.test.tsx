import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import EditGameModal from '../EditGameModal';
import { libraryService } from '../../../services/libraryService';
import type { LibraryItem } from '../../../types/library';

vi.mock('../../../services/libraryService', () => ({
  libraryService: {
    updateGame: vi.fn(),
    deleteGame: vi.fn(),
  },
}));

const baseItem: LibraryItem = {
  id: 'lib-1',
  user_id: 'user-1',
  game_id: 'game-1',
  status: 'PLAYING',
  rating: 8,
  review: 'Foarte distractiv.',
  hoursPlayed: null,
  matchesPlayed: null,
  wins: null,
  losses: null,
  winRate: null,
  added_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-02T10:00:00.000Z',
  game: {
    id: 'game-1',
    rawg_id: 3498,
    title: 'Grand Theft Auto V',
    cover_url: null,
    platform: 'PC',
    release_year: 2013,
    genres: 'Action',
  },
};

describe('EditGameModal', () => {
  beforeEach(() => {
    vi.mocked(libraryService.updateGame).mockReset();
  });

  it('afișează textul de confidențialitate sub câmpul de recenzie și calculează procentul de victorii în timp real', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    vi.mocked(libraryService.updateGame).mockResolvedValueOnce({
      ...baseItem,
      hoursPlayed: 42.5,
      matchesPlayed: 50,
      wins: 29,
      losses: 21,
      winRate: 58,
    });

    render(
      <EditGameModal
        item={baseItem}
        isOpen
        onClose={vi.fn()}
        onSaved={onSaved}
        onDeleted={vi.fn()}
      />
    );

    expect(
      screen.getByText(
        'Nota și recenzia ta vor fi vizibile celorlalți utilizatori.'
      )
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText('Ore jucate'), '42.5');
    await user.type(screen.getByLabelText('Partide jucate'), '50');
    await user.type(screen.getByLabelText('Victorii'), '29');
    await user.type(screen.getByLabelText('Înfrângeri'), '21');

    expect(screen.getByText('58%')).toBeInTheDocument();

    const saveButton = screen.getByRole('button', { name: 'Salvează' });
    expect(saveButton).toBeEnabled();

    await user.click(saveButton);

    expect(libraryService.updateGame).toHaveBeenCalledWith('lib-1', {
      status: 'PLAYING',
      rating: 8,
      review: 'Foarte distractiv.',
      hoursPlayed: 42.5,
      matchesPlayed: 50,
      wins: 29,
      losses: 21,
    });
    expect(onSaved).toHaveBeenCalledTimes(1);
  });

  it('validează valorile negative și regula wins + losses <= matches, dezactivând Salvează', async () => {
    const user = userEvent.setup();

    render(
      <EditGameModal
        item={baseItem}
        isOpen
        onClose={vi.fn()}
        onSaved={vi.fn()}
        onDeleted={vi.fn()}
      />
    );

    const hoursInput = screen.getByLabelText('Ore jucate');
    const matchesInput = screen.getByLabelText('Partide jucate');
    const winsInput = screen.getByLabelText('Victorii');
    const lossesInput = screen.getByLabelText('Înfrângeri');
    const saveButton = screen.getByRole('button', { name: 'Salvează' });

    await user.type(hoursInput, '-5');
    expect(
      screen.getByText('Valorile statistice nu pot fi negative.')
    ).toBeInTheDocument();
    expect(saveButton).toBeDisabled();

    await user.clear(hoursInput);
    await user.type(matchesInput, '10');
    await user.type(winsInput, '7');
    await user.type(lossesInput, '5');

    expect(
      screen.getByText(
        'Victoriile și înfrângerile nu pot depăși numărul de partide'
      )
    ).toBeInTheDocument();
    expect(saveButton).toBeDisabled();
  });
});
