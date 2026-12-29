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

const NON_EXISTENT_UUID = '00000000-0000-4000-8000-000000000000';

describe('Library Integration', () => {
  let aliceToken: string;
  let bobToken: string;

  beforeAll(async () => {
    if (userRepository instanceof InMemoryUserRepository) {
      userRepository.clear();
    }

    const aliceRes = await request(app).post('/api/auth/register').send({
      email: 'alice.lib@example.com',
      password: 'Password123',
      username: 'AliceLib',
    });
    aliceToken = aliceRes.body.token as string;

    const bobRes = await request(app).post('/api/auth/register').send({
      email: 'bob.lib@example.com',
      password: 'Password123',
      username: 'BobLib',
    });
    bobToken = bobRes.body.token as string;
  });

  beforeEach(() => {
    if (gameRepository instanceof InMemoryGameRepository) {
      gameRepository.clear();
    }
    if (libraryRepository instanceof InMemoryLibraryRepository) {
      libraryRepository.clear();
    }

    jest
      .spyOn(gamesService, 'getGameByRawgId')
      .mockImplementation(async (id) => {
        if (id === 101) {
          return {
            rawgId: 101,
            title: 'Cyber Quest',
            coverUrl: 'https://img.example.com/101.jpg',
            platforms: ['PC'],
            releaseYear: 2021,
            genres: ['RPG', 'Action'],
            description: 'RPG test game',
            metacritic: 88,
          };
        }
        return {
          rawgId: id,
          title: 'Puzzle World',
          coverUrl: 'https://img.example.com/102.jpg',
          platforms: ['PlayStation 5'],
          releaseYear: 2023,
          genres: ['Puzzle'],
          description: 'Puzzle test game',
          metacritic: 82,
        };
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('prevents adding the same game twice (409) and validates rating/status bounds on PATCH (400)', async () => {
    const first = await request(app)
      .post('/api/library')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rawgId: 101, status: 'PLAYING' });
    expect(first.status).toBe(201);

    const dup = await request(app)
      .post('/api/library')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rawgId: 101, status: 'COMPLETED' });
    expect(dup.status).toBe(409);

    const invalidRatingHigh = await request(app)
      .patch(`/api/library/${first.body.id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rating: 11 });
    expect(invalidRatingHigh.status).toBe(400);

    const invalidRatingLow = await request(app)
      .patch(`/api/library/${first.body.id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rating: 0 });
    expect(invalidRatingLow.status).toBe(400);
  });

  it('filters by platform/status, sorts by rating, and paginates results', async () => {
    const add1 = await request(app)
      .post('/api/library')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rawgId: 101, status: 'PLAYING' });

    const add2 = await request(app)
      .post('/api/library')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rawgId: 102, status: 'COMPLETED' });

    await request(app)
      .patch(`/api/library/${add1.body.id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rating: 7 });

    await request(app)
      .patch(`/api/library/${add2.body.id}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rating: 10 });

    const byPlatform = await request(app)
      .get('/api/library?platform=PC')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(byPlatform.status).toBe(200);
    expect(byPlatform.body.total).toBe(1);
    expect(byPlatform.body.items[0].game.title).toBe('Cyber Quest');

    const byStatus = await request(app)
      .get('/api/library?status=COMPLETED')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(byStatus.status).toBe(200);
    expect(byStatus.body.total).toBe(1);
    expect(byStatus.body.items[0].game.title).toBe('Puzzle World');

    const page1 = await request(app)
      .get('/api/library?sort=rating&order=desc&page=1&limit=1')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(page1.status).toBe(200);
    expect(page1.body.total).toBe(2);
    expect(page1.body.items).toHaveLength(1);
    expect(page1.body.items[0].rating).toBe(10);

    const page2 = await request(app)
      .get('/api/library?sort=rating&order=desc&page=2&limit=1')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(page2.status).toBe(200);
    expect(page2.body.items).toHaveLength(1);
    expect(page2.body.items[0].rating).toBe(7);
  });

  it('enforces ownership on DELETE (403), validates payloads (400/404), and deletes owned items (204)', async () => {
    const added = await request(app)
      .post('/api/library')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ rawgId: 101, status: 'WANT_TO_PLAY' });
    const itemId = added.body.id as string;

    const bobDelete = await request(app)
      .delete(`/api/library/${itemId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobDelete.status).toBe(403);

    const badStatus = await request(app)
      .patch(`/api/library/${itemId}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ status: 'INVALID_STATUS' });
    expect(badStatus.status).toBe(400);

    const missing = await request(app)
      .patch(`/api/library/${NON_EXISTENT_UUID}`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ status: 'PLAYING' });
    expect(missing.status).toBe(404);

    const delOk = await request(app)
      .delete(`/api/library/${itemId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(delOk.status).toBe(204);

    const delAgain = await request(app)
      .delete(`/api/library/${itemId}`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(delAgain.status).toBe(404);
  });
});