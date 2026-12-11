-- CreateEnum
CREATE TYPE "GenerationStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Conversation" ADD COLUMN     "errorMessage" TEXT,
ADD COLUMN     "generationStatus" "GenerationStatus";

-- CreateIndex
CREATE INDEX "Conversation_generationStatus_idx" ON "Conversation"("generationStatus");
