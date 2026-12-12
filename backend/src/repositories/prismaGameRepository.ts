import { Game as PrismaGame } from '@prisma/client';
import { Game } from '../types';
import { prisma } from '../utils/prisma';
import { IGameRepository } from './interfaces';

export function toDomainGame(record: PrismaGame): Game {
  return {
    id: record.id,
    rawg_id: record.rawgId ?? 0,
    title: record.title,
    cover_url: record.coverUrl,
    platform: record.platform ?? '',
    release_year: record.releaseYear,
    genres: record.genres ?? '',
  };
}

export class PrismaGameRepository implements IGameRepository {
  async findById(id: string): Promise<Game | null> {
    const record = await prisma.game.findUnique({ where: { id } });
    return record ? toDomainGame(record) : null;
  }

  async findByRawgId(rawgId: number): Promise<Game | null> {
    const record = await prisma.game.findUnique({ where: { rawgId } });
    return record ? toDomainGame(record) : null;
  }

  async create(data: Omit<Game, 'id'>): Promise<Game> {
    const record = await prisma.game.create({
      data: {
        rawgId: data.rawg_id,
        title: data.title,
        coverUrl: data.cover_url,
        platform: data.platform,
        releaseYear: data.release_year,
        genres: data.genres,
      },
    });
    return toDomainGame(record);
  }
}