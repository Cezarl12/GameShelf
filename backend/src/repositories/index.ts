import { InMemoryGameRepository } from './gameRepository';
import {
  IGameRepository,
  ILibraryRepository,
  IUserRepository,
} from './interfaces';
import { InMemoryLibraryRepository } from './libraryRepository';
import { PrismaGameRepository } from './prismaGameRepository';
import { PrismaLibraryRepository } from './prismaLibraryRepository';
import { PrismaUserRepository } from './prismaUserRepository';
import { InMemoryUserRepository } from './userRepository';

const useInMemory = process.env.NODE_ENV === 'test';

export const userRepository: IUserRepository = useInMemory
  ? new InMemoryUserRepository()
  : new PrismaUserRepository();

export const gameRepository: IGameRepository = useInMemory
  ? new InMemoryGameRepository()
  : new PrismaGameRepository();

export const libraryRepository: ILibraryRepository = useInMemory
  ? new InMemoryLibraryRepository(gameRepository)
  : new PrismaLibraryRepository();

export * from './interfaces';
export {
  InMemoryUserRepository,
  InMemoryGameRepository,
  InMemoryLibraryRepository,
  PrismaUserRepository,
  PrismaGameRepository,
  PrismaLibraryRepository,
};