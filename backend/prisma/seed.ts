import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('Password123!', 10);

  // 1. Utilizatori de test (parolă: Password123!)
  const alice = await prisma.user.upsert({
    where: { email: 'alice@gameshelf.test' },
    update: {},
    create: {
      email: 'alice@gameshelf.test',
      username: 'alice_gamer',
      password: hashedPassword,
      avatarUrl: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Alice',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@gameshelf.test' },
    update: {},
    create: {
      email: 'bob@gameshelf.test',
      username: 'bob_rpg',
      password: hashedPassword,
      avatarUrl: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Bob',
    },
  });

  // 2. Jocuri de test
  const gamesData = [
    {
      rawgId: 3328,
      title: 'The Witcher 3: Wild Hunt',
      coverUrl: 'https://media.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg',
      platform: 'PC, PlayStation 5, Xbox Series S/X',
      releaseYear: 2015,
      genres: 'Action, RPG',
    },
    {
      rawgId: 28,
      title: 'Red Dead Redemption 2',
      coverUrl: 'https://media.rawg.io/media/games/511/5118aff5091cb3efec399c808f8c598f.jpg',
      platform: 'PC, PlayStation 4, Xbox One',
      releaseYear: 2018,
      genres: 'Action, Adventure',
    },
    {
      rawgId: 326243,
      title: 'Elden Ring',
      coverUrl: 'https://media.rawg.io/media/games/b29/b294fdd866dcdb643e7bab370a552855.jpg',
      platform: 'PC, PlayStation 5, Xbox Series S/X',
      releaseYear: 2022,
      genres: 'Action, RPG',
    },
    {
      rawgId: 4200,
      title: 'Portal 2',
      coverUrl: 'https://media.rawg.io/media/games/2ba/2bac0e87cf45e5b508f227d281c9252a.jpg',
      platform: 'PC, PlayStation 3, Xbox 360',
      releaseYear: 2011,
      genres: 'Shooter, Puzzle',
    },
    {
      rawgId: 274755,
      title: 'Hades',
      coverUrl: 'https://media.rawg.io/media/games/1f4/1f47a270b8f241e4676b14d39ec620f7.jpg',
      platform: 'PC, Nintendo Switch, PlayStation 5',
      releaseYear: 2020,
      genres: 'Action, Indie, RPG',
    },
  ];

  const games = [];
  for (const game of gamesData) {
    const upserted = await prisma.game.upsert({
      where: { rawgId: game.rawgId },
      update: {},
      create: game,
    });
    games.push(upserted);
  }

  // 3. Colecțiile utilizatorilor (user_games)
  const userGamesData = [
    {
      userId: alice.id,
      gameId: games[0].id,
      status: 'COMPLETED' as const,
      rating: 10,
      review: 'Poveste excelentă și o lume foarte detaliată.',
      hoursPlayed: 112.5,
      matchesPlayed: null,
      wins: null,
      losses: null,
    },
    {
      userId: alice.id,
      gameId: games[2].id,
      status: 'PLAYING' as const,
      rating: 9,
      review: 'Dificil, dar merită fiecare oră jucată.',
      hoursPlayed: 48.0,
      matchesPlayed: 30,
      wins: 18,
      losses: 10,
    },
    {
      userId: alice.id,
      gameId: games[4].id,
      status: 'WANT_TO_PLAY' as const,
      rating: null,
      review: null,
      hoursPlayed: null,
      matchesPlayed: null,
      wins: null,
      losses: null,
    },
    {
      userId: bob.id,
      gameId: games[1].id,
      status: 'COMPLETED' as const,
      rating: 10,
      review: 'Cel mai bun joc open-world pe care l-am jucat.',
      hoursPlayed: 85.5,
      matchesPlayed: 20,
      wins: 14,
      losses: 6,
    },
    {
      userId: bob.id,
      gameId: games[3].id,
      status: 'COMPLETED' as const,
      rating: 8,
      review: 'Puzzle-uri foarte inteligente și umor bun.',
      hoursPlayed: 14.0,
      matchesPlayed: 10,
      wins: 8,
      losses: 2,
    },
    {
      userId: bob.id,
      gameId: games[2].id,
      status: 'WANT_TO_PLAY' as const,
      rating: 7,
      review: 'Îl reiau când am mai mult timp liber.',
      hoursPlayed: 5.5,
      matchesPlayed: 3,
      wins: 2,
      losses: 1,
    },
  ];

  for (const entry of userGamesData) {
    await prisma.userGame.upsert({
      where: {
        userId_gameId: {
          userId: entry.userId,
          gameId: entry.gameId,
        },
      },
      update: {},
      create: entry,
    });
  }

  console.log('Seed finalizat cu succes: 2 utilizatori, 5 jocuri, 6 intrări în user_games.');
}

main()
  .catch((error) => {
    console.error('Eroare la rularea seed-ului:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });