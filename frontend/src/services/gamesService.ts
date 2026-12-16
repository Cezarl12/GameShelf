import api from './api';
import type {
  GameReviewsResponse,
  RawgGameDetails,
  RawgSearchResult,
  SearchGamesResponse,
} from '../types/game';

export const gamesService = {
  async searchGames(query: string): Promise<RawgSearchResult[]> {
    const { data } = await api.get<SearchGamesResponse>('/games/search', {
      params: { q: query.trim() },
    });
    return data.results;
  },

  async getGameDetails(rawgId: number): Promise<RawgGameDetails> {
    const { data } = await api.get<RawgGameDetails>(`/games/${rawgId}`);
    return data;
  },

  async getGameReviews(
    rawgId: number,
    page = 1,
    limit = 10
  ): Promise<GameReviewsResponse> {
    const { data } = await api.get<GameReviewsResponse>(
      `/games/${rawgId}/reviews`,
      {
        params: { page, limit },
      }
    );
    return data;
  },
};
