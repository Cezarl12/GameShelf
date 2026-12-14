import { Prisma, User as PrismaUser } from '@prisma/client';
import { User } from '../types';
import { prisma } from '../utils/prisma';
import { IUserRepository } from './interfaces';

function toDomainUser(record: PrismaUser): User {
  return {
    id: record.id,
    email: record.email,
    password_hash: record.password,
    username: record.username,
    avatar_url: record.avatarUrl,
    created_at: record.createdAt,
  };
}

export class PrismaUserRepository implements IUserRepository {
  async findById(id: string): Promise<User | null> {
    const record = await prisma.user.findUnique({ where: { id } });
    return record ? toDomainUser(record) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const record = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    return record ? toDomainUser(record) : null;
  }

  async create(data: {
    email: string;
    password_hash: string;
    username: string;
  }): Promise<User> {
    const record = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        password: data.password_hash,
        username: data.username,
      },
    });
    return toDomainUser(record);
  }

  async update(
    id: string,
    data: { username?: string; avatar_url?: string | null }
  ): Promise<User | null> {
    try {
      const record = await prisma.user.update({
        where: { id },
        data: {
          ...(data.username !== undefined ? { username: data.username } : {}),
          ...(data.avatar_url !== undefined
            ? { avatarUrl: data.avatar_url }
            : {}),
        },
      });
      return toDomainUser(record);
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
      await prisma.user.delete({ where: { id } });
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
}