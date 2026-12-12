/*
  Warnings:

  - The `status` column on the `user_games` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "GameStatus" AS ENUM ('WANT_TO_PLAY', 'PLAYING', 'COMPLETED');

-- AlterTable
ALTER TABLE "user_games" DROP COLUMN "status",
ADD COLUMN     "status" "GameStatus" NOT NULL DEFAULT 'WANT_TO_PLAY';

-- CreateIndex
CREATE INDEX "games_title_idx" ON "games"("title");

-- CreateIndex
CREATE INDEX "user_games_user_id_status_idx" ON "user_games"("user_id", "status");

-- CreateIndex
CREATE INDEX "user_games_user_id_added_at_idx" ON "user_games"("user_id", "added_at");

-- CreateIndex
CREATE INDEX "user_games_game_id_idx" ON "user_games"("game_id");

-- Constrângere pentru nota unui joc (1 - 10 sau NULL)
ALTER TABLE "user_games"
ADD CONSTRAINT "user_games_rating_check"
CHECK ("rating" IS NULL OR ("rating" >= 1 AND "rating" <= 10));
