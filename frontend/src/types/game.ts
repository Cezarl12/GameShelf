import type { GameStatus } from './library';

export interface RawgSearchResult {
  rawgId: number;
  title: string;
  coverUrl: string | null;
  platforms: string[];
  releaseYear: number | null;
  genres: string[];
}

export interface RawgGameDetails extends RawgSearchResult {
  description: string | null;
  metacritic: number | null;
}

export interface SearchGamesResponse {
  results: RawgSearchResult[];
}

export interface GameReviewItem {
  id: string;
  username: string;
  avatarUrl: string | null;
  rating: number | null;
  review: string | null;
  status: GameStatus;
  updatedAt: string;
  isMine: boolean;
}

export interface GameReviewsSummary {
  averageRating: number | null;
  ratingsCount: number;
  reviewsCount: number;
}

export interface GameReviewsResponse {
  game: {
    rawgId: number;
    title: string;
    coverUrl: string | null;
  };
  summary: GameReviewsSummary;
  items: GameReviewItem[];
  total: number;
  page: number;
  limit: number;
}
