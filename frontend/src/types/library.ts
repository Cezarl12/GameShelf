export type GameStatus = 'WANT_TO_PLAY' | 'PLAYING' | 'COMPLETED';

export interface Game {
  id: string;
  rawg_id: number;
  title: string;
  cover_url: string | null;
  platform: string;
  release_year: number | null;
  genres: string;
}

export interface LibraryItem {
  id: string;
  user_id: string;
  game_id: string;
  status: GameStatus;
  rating: number | null;
  review: string | null;
  hoursPlayed?: number | null;
  hours_played?: number | null;
  matchesPlayed?: number | null;
  matches_played?: number | null;
  wins?: number | null;
  losses?: number | null;
  winRate?: number | null;
  added_at: string;
  updated_at: string;
  game: Game;
}

export type LibrarySortField = 'title' | 'rating' | 'added_at' | 'hours_played';
export type SortOrder = 'asc' | 'desc';

export interface LibraryQuery {
  status?: GameStatus;
  platform?: string;
  sort?: LibrarySortField;
  order?: SortOrder;
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
}

export interface TopGameByHours {
  rawgId: number;
  title: string;
  coverUrl: string | null;
  hours: number;
}

export interface TopGameByWinRate {
  rawgId: number;
  title: string;
  winRate: number;
  matches: number;
}

export interface PlayStats {
  totalHours: number;
  totalMatches: number;
  totalWins: number;
  totalLosses: number;
  winRate: number | null;
  topByHours: TopGameByHours[];
  topByWinRate: TopGameByWinRate[];
}

export interface ProfileStats {
  totalGames: number;
  byStatus: {
    WANT_TO_PLAY: number;
    PLAYING: number;
    COMPLETED: number;
  };
  averageRating: number | null;
  playStats?: PlayStats;
}

export function computeWinRate(
  wins: number | null | undefined,
  losses: number | null | undefined
): number | null {
  if (
    wins === null ||
    wins === undefined ||
    losses === null ||
    losses === undefined
  ) {
    return null;
  }
  const decided = wins + losses;
  if (decided <= 0) return null;
  return Math.round((wins / decided) * 1000) / 10;
}

export function getItemHoursPlayed(item: LibraryItem): number | null {
  const value = item.hoursPlayed ?? item.hours_played;
  if (value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function getItemMatchesPlayed(item: LibraryItem): number | null {
  const value = item.matchesPlayed ?? item.matches_played;
  if (value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function getItemWinRate(item: LibraryItem): number | null {
  if (item.winRate !== null && item.winRate !== undefined) {
    return item.winRate;
  }
  return computeWinRate(item.wins, item.losses);
}

export const GAME_STATUS_LABELS: Record<GameStatus, string> = {
  WANT_TO_PLAY: 'De jucat',
  PLAYING: 'În desfășurare',
  COMPLETED: 'Finalizat',
};

export const GAME_STATUS_BADGE_VARIANT: Record<
  GameStatus,
  'info' | 'primary' | 'success'
> = {
  WANT_TO_PLAY: 'info',
  PLAYING: 'primary',
  COMPLETED: 'success',
};
