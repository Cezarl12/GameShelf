import request from 'supertest';
import app from '../../src/app';
import {
  gameRepository,
  InMemoryGameRepository,
  InMemoryLibraryRepository,
  InMemoryUserRepository,
  libraryRepository,
  userRepository,
} from '../../src/repositories';
import { gamesService } from '../../src/services';

describe('Profile & Games Integration', () => {
  let token: string;

  beforeAll(async () => {
    if (userRepository instanceof InMemoryUserRepository) {
      userRepository.clear();
    }
    if (gameRepository instanceof InMemoryGameRepository) {
      gameRepository.clear();
    }
    if (libraryRepository instanceof InMemoryLibraryRepository) {
      libraryRepository.clear();
    }

    const reg = await request(app).post('/api/auth/register').send({
      email: 'profile@example.com',
      password: 'Password123',
      username: 'InitialName',
    });
    token = reg.body.token as string;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns current user profile without password and allows updating username/avatarUrl', async () => {
    const meRes = await request(app)
      .get('/api/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body).toMatchObject({
      email: 'profile@example.com',
      username: 'InitialName',
    });
    expect(meRes.body.password).toBeUndefined();

    const patchRes = await request(app)
      .patch('/api/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        username: 'UpdatedName',
        avatarUrl: 'https://img.example.com/avatar.png',
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.username).toBe('UpdatedName');
    expect(patchRes.body.avatar_url).toBe('https://img.example.com/avatar.png');

    const badPatch = await request(app)
      .patch('/api/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarUrl: 'not-a-valid-url' });
    expect(badPatch.status).toBe(400);
  });

  it('returns zeroed stats and null averageRating for an empty library', async () => {
    const statsRes = await request(app)
      .get('/api/me/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body).toEqual({
      totalGames: 0,
      byStatus: { WANT_TO_PLAY: 0, PLAYING: 0, COMPLETED: 0 },
      averageRating: null,
    });
  });

  it('returns game details for valid rawgId and 400 for invalid rawgId', async () => {
    jest.spyOn(gamesService, 'getGameByRawgId').mockResolvedValueOnce({
      rawgId: 3328,
      title: 'The Witcher 3: Wild Hunt',
      coverUrl: 'https://img.example.com/witcher.jpg',
      platforms: ['PC'],
      releaseYear: 2015,
      genres: ['RPG'],
      description: 'Action RPG',
      metacritic: 92,
    });

    const okRes = await request(app).get('/api/games/3328');
    expect(okRes.status).toBe(200);
    expect(okRes.body.title).toBe('The Witcher 3: Wild Hunt');

    const badId = await request(app).get('/api/games/abc');
    expect(badId.status).toBe(400);
  });
});