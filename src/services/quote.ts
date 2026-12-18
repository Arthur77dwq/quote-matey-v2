import { ActivityInitiator, QuoteStatus } from '@prisma/client';

import { createJobWithChat, getJobByIdForUser } from '@/db/job';
import {
  appendQuoteVersion,
  createQuoteWithInitialVersion,
  deleteQuoteForUser,
  getQuoteByIdForUser,
  listQuotesForUser,
} from '@/db/quote';
import { prisma } from '@/lib/prisma';
import {
  evaluateQuoteHealth,
  extractQuoteScope,
  extractQuoteTitle,
} from '@/lib/quote/parser';

export interface SaveGeneratedQuoteInput {
  uid: string;
  markdown: string;
  userPrompt?: string | null;
  jobId?: string | null;
  quoteId?: string | null;
}

export interface SavedQuoteMetadata {
  jobId: string;
  quoteId: string;
  versionId: string;
  version: string;
  versionNumber: number;
  title: string;
}

/**
 * Persists an AI-generated quote from chat.
 * - If `quoteId` is provided and accessible by `uid`, appends a new immutable
 *   QuoteVersion, recalculates QuoteHealth, and logs an AI QuoteActivity.
 * - Otherwise, ensures a Job (+ Chat + OWNER member) exists and creates a new
 *   Quote with initial version v1, QuoteHealth, QuoteAccess, and QuoteActivity.
 */
export async function saveGeneratedQuote(
  input: SaveGeneratedQuoteInput,
): Promise<SavedQuoteMetadata> {
  const title = extractQuoteTitle(input.markdown, input.userPrompt);
  const scope = extractQuoteScope(input.markdown, input.userPrompt);
  const health = evaluateQuoteHealth(input.markdown);

  if (input.quoteId) {
    const existingQuote = await getQuoteByIdForUser(input.quoteId, input.uid);
    if (existingQuote) {
      const { quote, version } = await appendQuoteVersion({
        quoteId: existingQuote.quoteId,
        title,
        details: input.markdown,
        supportedContext: input.userPrompt ?? null,
        health,
        activityTitle: 'Quote updated',
        activityDescription: input.userPrompt
          ? `Updated via chat: ${input.userPrompt.slice(0, 140)}`
          : 'Updated via AI chat.',
        initiator: ActivityInitiator.AI,
        icon: 'sparkles',
      });

      return {
        jobId: quote.jobId,
        quoteId: quote.quoteId,
        versionId: version.versionId,
        version: version.version,
        versionNumber: version.versionNumber,
        title: version.title,
      };
    }
  }

  return prisma.$transaction(async (tx) => {
    let resolvedJobId: string | null = input.jobId ?? null;

    if (resolvedJobId) {
      const existingJob = await getJobByIdForUser(resolvedJobId, input.uid);
      if (!existingJob) {
        resolvedJobId = null;
      }
    }

    const finalJobId =
      resolvedJobId ??
      (
        await createJobWithChat(
          {
            uid: input.uid,
            title,
            description: input.userPrompt?.trim() || title,
            scope,
          },
          tx,
        )
      ).jobId;

    const { quote, version } = await createQuoteWithInitialVersion(
      {
        jobId: finalJobId,
        uid: input.uid,
        title,
        details: input.markdown,
        supportedContext: input.userPrompt ?? null,
        health,
        activityTitle: 'Quote created',
        activityDescription: 'Initial quote generated from AI chat.',
        initiator: ActivityInitiator.AI,
        icon: 'file-plus',
      },
      tx,
    );

    return {
      jobId: quote.jobId,
      quoteId: quote.quoteId,
      versionId: version.versionId,
      version: version.version,
      versionNumber: version.versionNumber,
      title: version.title,
    };
  });
}

export async function getUserQuotes(uid: string) {
  return listQuotesForUser(uid);
}

export async function getUserQuoteDetail(quoteId: string, uid: string) {
  return getQuoteByIdForUser(quoteId, uid);
}

export async function updateUserQuote(input: {
  uid: string;
  quoteId: string;
  title?: string;
  details: string;
  changeNote?: string;
  status?: QuoteStatus;
}) {
  const existing = await getQuoteByIdForUser(input.quoteId, input.uid);
  if (!existing) return null;

  const title =
    input.title?.trim() ||
    existing.currentVersion?.title ||
    extractQuoteTitle(input.details);
  const health = evaluateQuoteHealth(input.details);

  return appendQuoteVersion({
    quoteId: existing.quoteId,
    title,
    details: input.details,
    health,
    activityTitle: 'Quote edited',
    activityDescription:
      input.changeNote?.trim() || 'Quote details updated by user.',
    initiator: ActivityInitiator.USER,
    icon: 'pencil',
    status: input.status,
  });
}

export async function deleteUserQuote(quoteId: string, uid: string) {
  return deleteQuoteForUser(quoteId, uid);
}

export async function restoreUserQuoteVersion(input: {
  uid: string;
  quoteId: string;
  targetVersionId: string;
}) {
  const existing = await getQuoteByIdForUser(input.quoteId, input.uid);
  if (!existing) return null;

  const targetVersion = existing.versions.find(
    (v) => v.versionId === input.targetVersionId,
  );
  if (!targetVersion) return null;

  const health = evaluateQuoteHealth(targetVersion.details);

  return appendQuoteVersion({
    quoteId: existing.quoteId,
    title: targetVersion.title,
    details: targetVersion.details,
    supportedContext: targetVersion.supportedContext,
    health,
    activityTitle: 'Quote restored',
    activityDescription: `Restored from ${targetVersion.version}.`,
    initiator: ActivityInitiator.USER,
    icon: 'history',
  });
}
