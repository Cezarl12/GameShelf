-- AlterTable
ALTER TABLE "user_games" ADD COLUMN     "hours_played" DECIMAL(7,1),
ADD COLUMN     "losses" INTEGER,
ADD COLUMN     "matches_played" INTEGER,
ADD COLUMN     "wins" INTEGER;

-- CreateIndex
CREATE INDEX "user_games_user_id_hours_played_idx" ON "user_games"("user_id", "hours_played");

-- Constrângeri pentru statisticile de joc
ALTER TABLE "user_games"
ADD CONSTRAINT "user_games_hours_played_check"
CHECK ("hours_played" IS NULL OR ("hours_played" >= 0 AND "hours_played" <= 99999.9));

ALTER TABLE "user_games"
ADD CONSTRAINT "user_games_matches_played_check"
CHECK ("matches_played" IS NULL OR "matches_played" >= 0);

ALTER TABLE "user_games"
ADD CONSTRAINT "user_games_wins_check"
CHECK ("wins" IS NULL OR "wins" >= 0);

ALTER TABLE "user_games"
ADD CONSTRAINT "user_games_losses_check"
CHECK ("losses" IS NULL OR "losses" >= 0);

ALTER TABLE "user_games"
ADD CONSTRAINT "user_games_wins_losses_matches_check"
CHECK (
  "wins" IS NULL
  OR "losses" IS NULL
  OR "matches_played" IS NULL
  OR ("wins" + "losses" <= "matches_played")
);
