-- CreateTable
CREATE TABLE "contender" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "year_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "media_id" UUID NOT NULL,
    "person_id" UUID,

    CONSTRAINT "contender_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "contender" ADD CONSTRAINT "contender_season_id_fkey" FOREIGN KEY ("year_id") REFERENCES "year"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contender" ADD CONSTRAINT "contender_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contender" ADD CONSTRAINT "contender_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contender" ADD CONSTRAINT "contender_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "person"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Partial unique indexes, written by hand: Prisma's schema can't express a
-- WHERE clause on an index. Copied from Supabase.
-- One row per media, category, and year for film nominees (no person).
CREATE UNIQUE INDEX "contender_unique_film" ON "contender"("media_id", "category_id", "year_id") WHERE "person_id" IS NULL;

-- One row per media, category, year, and person for acting nominees.
CREATE UNIQUE INDEX "contender_unique_actor" ON "contender"("media_id", "category_id", "year_id", "person_id") WHERE "person_id" IS NOT NULL;
