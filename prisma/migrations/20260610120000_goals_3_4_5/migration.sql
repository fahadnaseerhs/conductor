-- AlterTable
ALTER TABLE "candidates" ADD COLUMN "notionPageId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "candidates_notionPageId_key" ON "candidates"("notionPageId");

-- CreateTable
CREATE TABLE "approval_action_tokens" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_action_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "approval_action_tokens_token_key" ON "approval_action_tokens"("token");

-- AddForeignKey
ALTER TABLE "approval_action_tokens" ADD CONSTRAINT "approval_action_tokens_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
