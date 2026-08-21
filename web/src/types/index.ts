// Hand-written TS types mirroring api/prisma/schema.prisma. Shared by mock
// fixtures now and real API response typing once endpoints exist — see
// web/src/mocks/ and the per-feature hooks that currently return these shapes.

export type Locale = 'ar' | 'en'

// ---------- Users & roles ----------

export interface AppUser {
  id: string
  name: string
  email: string
  image: string | null
  localePreference: Locale
}

export interface Role {
  id: string
  name: string
  descriptionAr: string
  descriptionEn: string
  isSystemDefault: boolean
}

export type PermissionKey =
  | 'view_reports_all'
  | 'view_reports_assigned'
  | 'create_draft'
  | 'edit_own_draft'
  | 'edit_others_draft'
  | 'review_content'
  | 'publish_content'
  | 'assign_reports'
  | 'moderate_comments'
  | 'manage_taxonomy'
  | 'manage_users_roles'
  | 'manage_email'
  | 'manage_settings'

export interface Permission {
  key: PermissionKey
  descriptionAr: string
  descriptionEn: string
}

// ---------- Taxonomy ----------

export interface Category {
  id: string
  nameAr: string
  nameEn: string
  slug: string
  order: number
}

export interface Verdict {
  id: string
  labelAr: string
  labelEn: string
  color: string
  order: number
}

export interface Tag {
  id: string
  nameAr: string
  nameEn: string
  slug: string
}

// ---------- Submissions ----------

export type SubmissionReportType = 'CLAIM' | 'LINK' | 'PHOTO' | 'VIDEO' | 'AI_IMAGE'

export type SubmissionStatus =
  | 'NEW'
  | 'TRIAGED'
  | 'IN_DRAFT'
  | 'SUBMITTED_FOR_REVIEW'
  | 'REVIEWED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'REJECTED'
  | 'ARCHIVED'

export type SubmissionPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'

export interface Submission {
  id: string
  reportType: SubmissionReportType
  status: SubmissionStatus
  priority: SubmissionPriority
  claimText: string | null
  linkUrl: string | null
  /** Other supporting URLs the submitter attached — articles, posts, the same claim spreading elsewhere. */
  additionalLinks: string[]
  /** Free text: why the submitter suspects this is false, AI-generated, or manipulated. */
  reasoning: string | null
  submitter: AppUser | null
  createdByStaff: AppUser | null
  assignee: AppUser | null
  createdAt: string
  updatedAt: string
}

export interface SubmissionNote {
  id: string
  submissionId: string
  author: AppUser
  body: string
  createdAt: string
}

// ---------- Fact-checks ----------

export type ContentStatus =
  | 'DRAFT'
  | 'SUBMITTED_FOR_REVIEW'
  | 'REVIEWED'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'UNPUBLISHED'
  | 'ARCHIVED'

export interface FactCheckSource {
  id: string
  labelAr: string
  labelEn: string
  url: string
  type: string | null
  archivedUrl: string | null
  isRightOfReply: boolean
  order: number
}

export interface FactCheck {
  id: string
  slug: string
  titleAr: string
  titleEn: string
  summaryAr: string | null
  summaryEn: string | null
  claimBodyAr: string
  claimBodyEn: string
  responseBodyAr: string
  responseBodyEn: string
  category: Category | null
  verdict: Verdict | null
  author: AppUser
  reviewer: AppUser | null
  supervisor: AppUser | null
  status: ContentStatus
  isPublishable: boolean
  publishedAt: string | null
  viewCount: number
  coverImageUrl: string | null
  /** Supporting video evidence (e.g. the manipulated clip itself), distinct from coverImageUrl. */
  videoUrl: string | null
  sources: FactCheckSource[]
  tags: Tag[]
  createdAt: string
  updatedAt: string
}

// ---------- Articles & resources ----------

export type ArticleOrigin = 'SUBMISSION' | 'TEAM'

export interface Article {
  id: string
  slug: string
  titleAr: string
  titleEn: string
  summaryAr: string | null
  summaryEn: string | null
  bodyAr: string
  bodyEn: string
  category: Category | null
  author: AppUser
  status: ContentStatus
  publishedAt: string | null
  coverImageUrl: string | null
  videoUrl: string | null
  // An article is VAR verifying a piece of news and writing it up — this is
  // that original news/claim, kept distinct from the article body itself.
  // `originalNewsOrigin` is who surfaced it: a member of the public via
  // Submit a Claim, or the VAR team itself (e.g. via the news ticker).
  originalNewsSummaryAr: string | null
  originalNewsSummaryEn: string | null
  originalNewsUrl: string | null
  originalNewsOrigin: ArticleOrigin | null
  originalNewsSubmittedByAr: string | null
  originalNewsSubmittedByEn: string | null
  createdAt: string
}

export interface Resource {
  id: string
  titleAr: string
  titleEn: string
  descriptionAr: string | null
  descriptionEn: string | null
  fileUrl: string | null
  externalUrl: string | null
  videoUrl: string | null
  category: string | null
  createdAt: string
}

// ---------- Workshops & trainings ----------

export type EventFormat = 'ONSITE' | 'ONLINE' | 'HYBRID'

export type EventFieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'EMAIL'
  | 'PHONE'
  | 'SELECT'
  | 'MULTI_SELECT'
  | 'RADIO'
  | 'DATE'
  | 'FILE'

export interface EventFormField {
  id: string
  fieldType: EventFieldType
  labelAr: string
  labelEn: string
  isRequired: boolean
  options: string[] | null
  displayOrder: number
  helpTextAr: string | null
  helpTextEn: string | null
}

export interface WorkshopEvent {
  id: string
  slug: string
  titleAr: string
  titleEn: string
  descriptionAr: string
  descriptionEn: string
  format: EventFormat
  locationOrPlatformNote: string | null
  capacity: number | null
  registeredCount: number
  registrationOpen: boolean
  registrationDeadline: string | null
  startsAt: string
  endsAt: string | null
  coverImageUrl: string | null
  formFields: EventFormField[]
}

export type RegistrationStatus = 'REGISTERED' | 'WAITLISTED' | 'CANCELLED' | 'ATTENDED'

export interface EventRegistration {
  id: string
  eventId: string
  fullName: string
  email: string
  answers: Record<string, unknown>
  status: RegistrationStatus
  createdAt: string
}

// ---------- Comments ----------

export type CommentStatus = 'PENDING' | 'APPROVED' | 'HIDDEN'

export interface Comment {
  id: string
  factCheckId: string
  user: AppUser
  body: string
  status: CommentStatus
  createdAt: string
}

// ---------- Error reports & contact ----------

export type ErrorReportStatus = 'NEW' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED'

export interface ErrorReport {
  id: string
  factCheck: Pick<FactCheck, 'id' | 'slug' | 'titleAr' | 'titleEn'> | null
  reporterName: string | null
  reporterEmail: string | null
  message: string
  status: ErrorReportStatus
  createdAt: string
}

export type ContactMessageStatus = 'NEW' | 'READ' | 'RESPONDED'

export interface ContactMessage {
  id: string
  name: string
  email: string
  subject: string | null
  message: string
  isJoinTeamRequest: boolean
  status: ContactMessageStatus
  createdAt: string
}

// ---------- Newsletter & email ----------

export type NewsletterSubscriberStatus = 'SUBSCRIBED' | 'UNSUBSCRIBED' | 'PENDING'

export interface NewsletterSubscriber {
  id: string
  email: string
  status: NewsletterSubscriberStatus
  source: string | null
  createdAt: string
}

export interface EmailTemplate {
  id: string
  key: string
  subjectAr: string
  subjectEn: string
  bodyAr: string
  bodyEn: string
  updatedAt: string
}

export type CampaignStatus = 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'SENT' | 'FAILED'

export interface NewsletterCampaign {
  id: string
  subject: string
  segment: string | null
  status: CampaignStatus
  scheduledAt: string | null
  sentAt: string | null
}

// ---------- Activity log ----------

export type ActivityLogCategory =
  | 'SUBMISSIONS'
  | 'CONTENT'
  | 'COMMENTS'
  | 'USERS_ROLES'
  | 'COMMUNICATIONS'
  | 'REGISTRATIONS'
  | 'SETTINGS_BRANDING'
  | 'AUTHENTICATION'

export interface ActivityLogEntry {
  id: string
  category: ActivityLogCategory
  action: string
  actor: AppUser | null
  entityType: string
  entityId: string
  entityLabel: string
  createdAt: string
}

// ---------- Site settings ----------

export interface SiteSettings {
  primaryColor: string
  secondaryColor: string
  ctaColor: string
  logoLightUrl: string | null
  logoDarkUrl: string | null
}

// ---------- Editable static pages ----------

/**
 * The About-menu pages (About, Methodology, Guide, Funding, Correction Policy,
 * Privacy, Terms). Their copy used to be hardcoded in the `static` locale
 * namespace, which meant VAR staff couldn't change a word without a deploy. It now
 * lives in mocks/data/static-pages.json and is edited from the dashboard, the
 * same dev-data-api write path every other collection uses.
 *
 * `layout` picks the public renderer, so one content shape serves very
 * different-looking pages and staff can restyle a page without a code change.
 */
export type StaticPageLayout = 'about' | 'steps' | 'cards' | 'document'

/** Emphasis for one section within a page. */
export type StaticPageSectionVariant = 'default' | 'highlight' | 'quote'

export interface StaticPageSection {
  id: string
  /** lucide-react icon name, resolved through components/composite/iconMap.ts. */
  icon: string
  variant: StaticPageSectionVariant
  titleAr: string
  titleEn: string
  bodyAr: string
  bodyEn: string
}

export interface StaticPage {
  id: string
  /** Matches the public route segment, e.g. 'correction-policy' -> /correction-policy */
  slug: string
  layout: StaticPageLayout
  icon: string
  eyebrowAr: string
  eyebrowEn: string
  titleAr: string
  titleEn: string
  introAr: string
  introEn: string
  updatedAt: string
  sections: StaticPageSection[]
}
