import {
  Game as PrismaGame,
  Prisma,
  UserGame as PrismaUserGame,
} from '@prisma/client';
import {
  GameStatus,
  LibraryItem,
  LibraryQuery,
  PaginatedResult,
  ProfileStats,
  UserGame,
} from '../types';
import { prisma } from '../utils/prisma';
import { ILibraryRepository } from './interfaces';
import { toDomainGame } from './prismaGameRepository';

function toDomainUserGame(record: PrismaUserGame): UserGame {
  return {
    id: record.id,
    user_id: record.userId,
    game_id: record.gameId,
    status: record.status as GameStatus,
    rating: record.rating,
    review: record.review,
    added_at: record.addedAt,
    updated_at: record.updatedAt,
  };
}

function toDomainLibraryItem(
  record: PrismaUserGame & { game: PrismaGame }
): LibraryItem {
  return {
    ...toDomainUserGame(record),
    game: toDomainGame(record.game),
  };
}

export class PrismaLibraryRepository implements ILibraryRepository {
  async findById(id: string): Promise<LibraryItem | null> {
    const record = await prisma.userGame.findUnique({
      where: { id },
      include: { game: true },
    });
    return record ? toDomainLibraryItem(record) : null;
  }

  async findByUserAndGame(
    userId: string,
    gameId: string
  ): Promise<UserGame | null> {
    const record = await prisma.userGame.findUnique({
      where: {
        userId_gameId: { userId, gameId },
      },
    });
    return record ? toDomainUserGame(record) : null;
  }

  async findByUserId(
    userId: string,
    query: LibraryQuery
  ): Promise<PaginatedResult<LibraryItem>> {
    const where: Prisma.UserGameWhereInput = {
      userId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.platform
        ? {
            game: {
              platform: {
                contains: query.platform,
                mode: 'insensitive',
              },
            },
          }
        : {}),
    };

    const sortField = query.sort ?? 'added_at';
    const sortOrder = query.order ?? 'desc';

    let orderBy: Prisma.UserGameOrderByWithRelationInput;
    if (sortField === 'title') {
      orderBy = { game: { title: sortOrder } };
    } else if (sortField === 'rating') {
      orderBy = { rating: { sort: sortOrder, nulls: 'last' } };
    } else {
      orderBy = { addedAt: sortOrder };
    }

    const skip = (query.page - 1) * query.limit;

    const [records, total] = await Promise.all([
      prisma.userGame.findMany({
        where,
        include: { game: true },
        orderBy,
        skip,
        take: query.limit,
      }),
      prisma.userGame.count({ where }),
    ]);

    return {
      items: records.map(toDomainLibraryItem),
      total,
      page: query.page,
    };
  }

  async create(data: {
    user_id: string;
    game_id: string;
    status: GameStatus;
  }): Promise<LibraryItem> {
    const record = await prisma.userGame.create({
      data: {
        userId: data.user_id,
        gameId: data.game_id,
        status: data.status,
      },
      include: { game: true },
    });
    return toDomainLibraryItem(record);
  }

  async update(
    id: string,
    data: {
      status?: GameStatus;
      rating?: number | null;
      review?: string | null;
    }
  ): Promise<LibraryItem | null> {
    try {
      const record = await prisma.userGame.update({
        where: { id },
        data: {
          ...(data.status !== undefined ? { status: data.status } : {}),
          ...(data.rating !== undefined ? { rating: data.rating } : {}),
          ...(data.review !== undefined ? { review: data.review } : {}),
        },
        include: { game: true },
      });
      return toDomainLibraryItem(record);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }
      throw error;
    }
  }

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.userGame.delete({ where: { id } });
      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return false;
      }
      throw error;
    }
  }

  async deleteByUserId(userId: string): Promise<void> {
    await prisma.userGame.deleteMany({ where: { userId } });
  }

  async getStatsByUserId(userId: string): Promise<ProfileStats> {
    const [grouped, ratingAgg] = await Promise.all([
      prisma.userGame.groupBy({
        by: ['status'],
        where: { userId },
        _count: { _all: true },
      }),
      prisma.userGame.aggregate({
        where: { userId, rating: { not: null } },
        _avg: { rating: true },
      }),
    ]);

    const byStatus: ProfileStats['byStatus'] = {
      WANT_TO_PLAY: 0,
      PLAYING: 0,
      COMPLETED: 0,
    };

    let totalGames = 0;
    for (const row of grouped) {
      const status = row.status as GameStatus;
      if (status in byStatus) {
        byStatus[status] = row._count._all;
      }
      totalGames += row._count._all;
    }

    const avg = ratingAgg._avg.rating;
    const averageRating = avg !== null ? Number(avg.toFixed(2)) : null;

    return {
      totalGames,
      byStatus,
      averageRating,
    };
  }
}