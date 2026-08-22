import type { ContentStatus } from '@prisma/client';

/**
 * The fact-check lifecycle, in one place.
 *
 * Kept separate from the service so the rules are testable in isolation and
 * readable without wading through Prisma calls — these are the rules a reviewer
 * needs to check against product.md's state-machine table.
 */

/** Legal status transitions. Anything absent is rejected. */
const TRANSITIONS: Record<ContentStatus, ContentStatus[]> = {
  DRAFT: ['SUBMITTED_FOR_REVIEW', 'ARCHIVED'],
  // A reviewer can send work back to DRAFT, or move it on.
  SUBMITTED_FOR_REVIEW: ['REVIEWED', 'DRAFT', 'ARCHIVED'],
  // REVIEWED is where Trainee work ends: reviewed, feedback given, never
  // published. Editor work continues to APPROVED.
  REVIEWED: ['APPROVED', 'DRAFT', 'ARCHIVED'],
  APPROVED: ['PUBLISHED', 'DRAFT', 'ARCHIVED'],
  PUBLISHED: ['UNPUBLISHED', 'ARCHIVED'],
  UNPUBLISHED: ['PUBLISHED', 'ARCHIVED'],
  // Terminal.
  ARCHIVED: [],
};

export function canTransition(from: ContentStatus, to: ContentStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export function allowedTransitions(from: ContentStatus): ContentStatus[] {
  return TRANSITIONS[from] ?? [];
}

/** Statuses that put content in front of the public. */
export function isPublicStatus(status: ContentStatus): boolean {
  return status === 'PUBLISHED';
}

/**
 * The Trainee/Intern rule.
 *
 * Takes the record's own snapshotted flag — never a role, never a permission,
 * never the caller. That signature is the whole point: there is no way to call
 * this with the author's *current* role, so the "promoted author unlocks old
 * drafts" bug is unrepresentable rather than merely avoided.
 *
 * product.md: "the content is permanently barred from ever being published, no
 * matter what... Do not implement this as a simple permission check — a
 * permission change must never be able to retroactively make old training
 * content go live."
 */
export function isBarredFromPublication(record: { isPublishable: boolean }): boolean {
  return !record.isPublishable;
}

/**
 * Whether a status change would put barred content in front of the public.
 *
 * Checked on the transition rather than only on PUBLISHED, so any future
 * public-facing status is covered by the same gate instead of needing to be
 * remembered separately.
 */
export function violatesPublicationBar(
  record: { isPublishable: boolean },
  nextStatus: ContentStatus,
): boolean {
  return isPublicStatus(nextStatus) && isBarredFromPublication(record);
}
