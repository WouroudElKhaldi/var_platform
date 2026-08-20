import type {
  CommentStatus,
  ContactMessageStatus,
  ContentStatus,
  ErrorReportStatus,
  RegistrationStatus,
  SubmissionPriority,
  SubmissionStatus,
} from '@/types'

// Status color semantics: navy = new/needs a look, gold = actively being
// worked, muted = resolved/closed. Colocated here since both the submission
// inbox and the submission detail page need the same mapping.
export const submissionStatusColor: Record<SubmissionStatus, string> = {
  NEW: 'bg-primary/10 text-primary',
  TRIAGED: 'bg-accent/20 text-accent-foreground',
  IN_DRAFT: 'bg-accent/20 text-accent-foreground',
  SUBMITTED_FOR_REVIEW: 'bg-accent/20 text-accent-foreground',
  REVIEWED: 'bg-accent/20 text-accent-foreground',
  APPROVED: 'bg-muted text-muted-foreground',
  PUBLISHED: 'bg-muted text-muted-foreground',
  REJECTED: 'bg-muted text-muted-foreground',
  ARCHIVED: 'bg-muted text-muted-foreground',
}

// Priority color semantics: low-key up to loud — URGENT gets a solid
// highlight fill so it reads at a glance, HIGH gets the same hue as a tint.
export const submissionPriorityColor: Record<SubmissionPriority, string> = {
  LOW: 'bg-muted text-muted-foreground',
  NORMAL: 'bg-primary/10 text-primary',
  // --highlight text on its own 10%-tint background is ~3.3:1 — short of the
  // 4.5:1 badge text needs, so light mode uses a darkened shade of it; dark
  // mode keeps the brighter orange since it already clears 4.5:1 there.
  HIGH: 'bg-highlight/10 text-[#be3c01] dark:text-highlight',
  URGENT: 'bg-highlight text-highlight-foreground',
}

// Role badge/header colors, keyed by role display name. Covers the four
// seeded default roles (see api/prisma/seed.ts and mockRoles); an unrecognized
// or custom role name falls back to defaultRoleColor below.
export const roleColor: Record<string, string> = {
  Admin: 'bg-accent/20 text-accent-foreground',
  Supervisor: 'bg-primary/10 text-primary',
  Editor: 'bg-chart-5/10 text-chart-5',
  Trainee: 'bg-muted text-muted-foreground',
}

export const defaultRoleColor = 'bg-muted text-muted-foreground'

// Content lifecycle color semantics, same navy/gold/muted vocabulary as
// submissionStatusColor above: muted = inactive (draft, archived), gold tint
// = actively moving through review, navy = live on the site. UNPUBLISHED is
// the one state that needs a human's attention (content was pulled), so it
// gets the same darkened-highlight treatment submissionPriorityColor uses
// for HIGH.
export const contentStatusColor: Record<ContentStatus, string> = {
  DRAFT: 'bg-muted text-muted-foreground',
  SUBMITTED_FOR_REVIEW: 'bg-accent/20 text-accent-foreground',
  REVIEWED: 'bg-accent/20 text-accent-foreground',
  APPROVED: 'bg-accent/20 text-accent-foreground',
  PUBLISHED: 'bg-primary/10 text-primary',
  UNPUBLISHED: 'bg-highlight/10 text-[#be3c01] dark:text-highlight',
  ARCHIVED: 'bg-muted text-muted-foreground',
}

// Error reports: NEW is unreviewed and needs a look (navy, matching
// submissionStatusColor's NEW), REVIEWED is being worked (gold tint),
// RESOLVED/DISMISSED are terminal (muted).
export const errorReportStatusColor: Record<ErrorReportStatus, string> = {
  NEW: 'bg-primary/10 text-primary',
  REVIEWED: 'bg-accent/20 text-accent-foreground',
  RESOLVED: 'bg-muted text-muted-foreground',
  DISMISSED: 'bg-muted text-muted-foreground',
}

// Contact messages: NEW needs a look, READ is in progress, RESPONDED is done.
export const contactMessageStatusColor: Record<ContactMessageStatus, string> = {
  NEW: 'bg-primary/10 text-primary',
  READ: 'bg-accent/20 text-accent-foreground',
  RESPONDED: 'bg-muted text-muted-foreground',
}

// Comment moderation: PENDING needs a moderator's decision (navy), APPROVED
// is a resolved-good outcome (muted, same as submissions' terminal states),
// HIDDEN is a moderation call worth flagging at a glance so it gets the
// narrow highlight-orange treatment reserved for alerts/priority items.
export const commentStatusColor: Record<CommentStatus, string> = {
  PENDING: 'bg-primary/10 text-primary',
  APPROVED: 'bg-muted text-muted-foreground',
  HIDDEN: 'bg-highlight/10 text-[#be3c01] dark:text-highlight',
}

// Workshop registrants: REGISTERED/ATTENDED are the "good" outcomes (muted —
// nothing left to do), WAITLISTED needs a look (navy), CANCELLED is muted.
export const registrationStatusColor: Record<RegistrationStatus, string> = {
  REGISTERED: 'bg-muted text-muted-foreground',
  WAITLISTED: 'bg-primary/10 text-primary',
  CANCELLED: 'bg-muted text-muted-foreground',
  ATTENDED: 'bg-accent/20 text-accent-foreground',
}
