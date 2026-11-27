/*
  Warnings:

  - The values [PROCESSING] on the enum `GenerationStatus` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "GenerationStatus_new" AS ENUM ('PENDING', 'STREAMING', 'COMPLETED', 'FAILED', 'CANCELLED');
ALTER TABLE "Conversation" ALTER COLUMN "generationStatus" TYPE "GenerationStatus_new" USING ("generationStatus"::text::"GenerationStatus_new");
ALTER TYPE "GenerationStatus" RENAME TO "GenerationStatus_old";
ALTER TYPE "GenerationStatus_new" RENAME TO "GenerationStatus";
DROP TYPE "public"."GenerationStatus_old";
COMMIT;
