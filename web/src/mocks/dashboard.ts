import type {
  ActivityLogEntry,
  AppUser,
  Comment,
  ContactMessage,
  EmailTemplate,
  ErrorReport,
  NewsletterSubscriber,
  Role,
} from '@/types'
import rolesData from './data/roles.json'
import teamMembersData from './data/team-members.json'
import commentsData from './data/comments.json'
import errorReportsData from './data/error-reports.json'
import contactMessagesData from './data/contact-messages.json'
import newsletterSubscribersData from './data/newsletter-subscribers.json'
import emailTemplatesData from './data/email-templates.json'
import activityLogData from './data/activity-log.json'

// Backed by data/*.json — see taxonomy.ts for why.
export const mockRoles = rolesData as Role[]
export const mockTeamMembers = teamMembersData as { id: string; user: AppUser; roleName: string }[]
export const mockComments = commentsData as Comment[]
export const mockErrorReports = errorReportsData as ErrorReport[]
export const mockContactMessages = contactMessagesData as ContactMessage[]
export const mockNewsletterSubscribers = newsletterSubscribersData as NewsletterSubscriber[]
export const mockEmailTemplates = emailTemplatesData as EmailTemplate[]
export const mockActivityLog = activityLogData as ActivityLogEntry[]
