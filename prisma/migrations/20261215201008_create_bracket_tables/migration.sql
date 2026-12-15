-- CreateTable
CREATE TABLE "bracket" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category_id" UUID NOT NULL,
    "year_id" UUID NOT NULL,

    CONSTRAINT "bracket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bracket_item" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bracket_id" UUID NOT NULL,
    "contender_id" UUID NOT NULL,
    "seed" INTEGER NOT NULL,

    CONSTRAINT "bracket_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bracket_match" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bracket_id" UUID NOT NULL,
    "bracket_round_id" UUID NOT NULL,
    "parent_match_id" UUID,
    "contender1_id" UUID,
    "contender2_id" UUID,
    "winner_id" UUID,

    CONSTRAINT "bracket_match_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bracket_round" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bracket_id" UUID NOT NULL,
    "round_number" INTEGER NOT NULL,
    "start_date" TIMESTAMPTZ NOT NULL,
    "end_date" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "bracket_round_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bracket_vote" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bracket_match_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "voted_for_id" UUID NOT NULL,

    CONSTRAINT "bracket_vote_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "bracket" ADD CONSTRAINT "bracket_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket" ADD CONSTRAINT "bracket_season_id_fkey" FOREIGN KEY ("year_id") REFERENCES "year"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_item" ADD CONSTRAINT "bracket_item_bracket_id_fkey" FOREIGN KEY ("bracket_id") REFERENCES "bracket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_item" ADD CONSTRAINT "bracket_item_contender_id_fkey" FOREIGN KEY ("contender_id") REFERENCES "contender"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_match" ADD CONSTRAINT "bracket_match_bracket_id_fkey" FOREIGN KEY ("bracket_id") REFERENCES "bracket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_match" ADD CONSTRAINT "bracket_match_bracket_round_id_fkey" FOREIGN KEY ("bracket_round_id") REFERENCES "bracket_round"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_match" ADD CONSTRAINT "bracket_match_parent_match_id_fkey" FOREIGN KEY ("parent_match_id") REFERENCES "bracket_match"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_match" ADD CONSTRAINT "bracket_match_contender1_id_fkey" FOREIGN KEY ("contender1_id") REFERENCES "bracket_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_match" ADD CONSTRAINT "bracket_match_contender2_id_fkey" FOREIGN KEY ("contender2_id") REFERENCES "bracket_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_match" ADD CONSTRAINT "bracket_match_winner_id_fkey" FOREIGN KEY ("winner_id") REFERENCES "bracket_item"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_round" ADD CONSTRAINT "bracket_round_bracket_id_fkey" FOREIGN KEY ("bracket_id") REFERENCES "bracket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_vote" ADD CONSTRAINT "bracket_vote_bracket_match_id_fkey" FOREIGN KEY ("bracket_match_id") REFERENCES "bracket_match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_vote" ADD CONSTRAINT "bracket_vote_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "accounts"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bracket_vote" ADD CONSTRAINT "bracket_vote_voted_for_id_fkey" FOREIGN KEY ("voted_for_id") REFERENCES "bracket_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
