import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProfilePage from '../ProfilePage';
import { profileService } from '../../services/profileService';
import type { User } from '../../types/auth';
import type { ProfileStats } from '../../types/library';

vi.mock('../../services/profileService', () => ({
  profileService: {
    getProfile: vi.fn(),
    getStats: vi.fn(),
    updateProfile: vi.fn(),
    deleteAccount: vi.fn(),
  },
}));

const mockLogout = vi.fn();
const mockUpdateUser = vi.fn();

const sampleUser: User = {
  id: 'u-1',
  email: 'cezar@example.com',
  username: 'cezarl12',
  avatar_url: null,
  created_at: '2026-11-01T10:00:00.000Z',
};

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: sampleUser,
    logout: mockLogout,
    updateUser: mockUpdateUser,
  }),
}));

describe('ProfilePage - Statistici de joc (FE-3)', () => {
  beforeEach(() => {
    vi.mocked(profileService.getProfile).mockResolvedValue(sampleUser);
  });

  it('afișează secțiunea „Statistici de joc” cu cele 4 carduri, Top 5 după ore și Cele mai bune procente de victorii', async () => {
    const statsWithPlayData: ProfileStats = {
      totalGames: 18,
      byStatus: {
        WANT_TO_PLAY: 5,
        PLAYING: 4,
        COMPLETED: 9,
      },
      averageRating: 7.9,
      playStats: {
        totalHours: 412.5,
        totalMatches: 230,
        totalWins: 131,
        totalLosses: 92,
        winRate: 58.7,
        topByHours: [
          {
            rawgId: 3498,
            title: 'Grand Theft Auto V',
            coverUrl: null,
            hours: 120,
          },
          {
            rawgId: 4200,
            title: 'Counter-Strike 2',
            coverUrl: null,
            hours: 95,
          },
        ],
        topByWinRate: [
          {
            rawgId: 4200,
            title: 'Counter-Strike 2',
            winRate: 71.4,
            matches: 35,
          },
        ],
      },
    };

    vi.mocked(profileService.getStats).mockResolvedValueOnce(statsWithPlayData);

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: 'Statistici de joc' })
    ).toBeInTheDocument();
    expect(screen.getByText('412.5 h')).toBeInTheDocument();
    expect(screen.getByText('230')).toBeInTheDocument();
    expect(screen.getByText('131')).toBeInTheDocument();
    expect(screen.getByText('92')).toBeInTheDocument();
    expect(screen.getByText('58.7%')).toBeInTheDocument();

    expect(screen.getByText('Top 5 jocuri după ore')).toBeInTheDocument();
    expect(screen.getByText('Grand Theft Auto V')).toBeInTheDocument();
    expect(screen.getByText('120 h')).toBeInTheDocument();

    expect(
      screen.getByText('Cele mai bune procente de victorii')
    ).toBeInTheDocument();
    expect(screen.getByText('🏆 71.4%')).toBeInTheDocument();
    expect(screen.getByText('35 partide')).toBeInTheDocument();
  });

  it('afișează starea goală când nu există ore sau partide înregistrate', async () => {
    const emptyPlayStats: ProfileStats = {
      totalGames: 3,
      byStatus: {
        WANT_TO_PLAY: 2,
        PLAYING: 1,
        COMPLETED: 0,
      },
      averageRating: null,
      playStats: {
        totalHours: 0,
        totalMatches: 0,
        totalWins: 0,
        totalLosses: 0,
        winRate: null,
        topByHours: [],
        topByWinRate: [],
      },
    };

    vi.mocked(profileService.getStats).mockResolvedValueOnce(emptyPlayStats);

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(
        'Adaugă ore sau partide la jocurile tale ca să vezi statistici.'
      )
    ).toBeInTheDocument();
  });
});
