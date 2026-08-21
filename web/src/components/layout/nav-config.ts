// Central nav config — layout shells render from these lists instead of
// hardcoding links per page, so adding a page is a one-line change here.

import {
  LayoutDashboard,
  Inbox,
  FileCheck2,
  ListChecks,
  Newspaper,
  BookOpen,
  CalendarDays,
  Image,
  FolderTree,
  ShieldCheck,
  Tags,
  MessageSquare,
  AlertTriangle,
  Mail,
  FileText,
  Send,
  Users,
  KeyRound,
  BarChart3,
  History,
  Bot,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  labelKey: string
  icon?: LucideIcon
  /** Roles allowed to see this item. Omitted = visible to everyone signed in. */
  roles?: string[]
}

export type PublicNavEntry =
  | { type: 'link'; to: string; labelKey: string }
  | { type: 'category-dropdown'; labelKey: string }
  | { type: 'verdict-dropdown'; labelKey: string }
  | { type: 'about-mega-menu'; labelKey: string }

export const publicNavItems: PublicNavEntry[] = [
  { type: 'link', to: '/', labelKey: 'nav.home' },
  { type: 'category-dropdown', labelKey: 'nav.factChecks' },
  { type: 'verdict-dropdown', labelKey: 'nav.verdictTypes' },
  { type: 'link', to: '/articles', labelKey: 'nav.articles' },
  { type: 'link', to: '/workshops', labelKey: 'nav.workshops' },
  { type: 'link', to: '/resources', labelKey: 'nav.resources' },
  { type: 'about-mega-menu', labelKey: 'nav.about' },
]

// Shared by the desktop About mega-menu and the mobile accordion so the two
// never drift out of sync.
export const aboutMenuItemKeys = ['about', 'methodology', 'guide', 'funding', 'privacy', 'correctionPolicy', 'terms'] as const
export const aboutMenuPaths: Record<(typeof aboutMenuItemKeys)[number], string> = {
  about: '/about',
  methodology: '/methodology',
  guide: '/guide',
  funding: '/funding',
  privacy: '/privacy',
  correctionPolicy: '/correction-policy',
  terms: '/terms',
}

export const footerAboutLinks: NavItem[] = [
  { to: '/about', labelKey: 'nav.about' },
  { to: '/methodology', labelKey: 'nav.methodology' },
  { to: '/guide', labelKey: 'nav.guide' },
  { to: '/funding', labelKey: 'nav.funding' },
  { to: '/privacy', labelKey: 'nav.privacy' },
  { to: '/correction-policy', labelKey: 'nav.correctionPolicy' },
  { to: '/contact', labelKey: 'nav.contact' },
]

export const dashboardNavGroups: { titleKey: string; items: NavItem[] }[] = [
  {
    titleKey: 'nav.groups.overview',
    items: [{ to: '/dashboard', labelKey: 'nav.dashboardHome', icon: LayoutDashboard }],
  },
  {
    titleKey: 'nav.groups.editorial',
    items: [
      { to: '/dashboard/submissions', labelKey: 'nav.submissionInbox', icon: Inbox },
      { to: '/dashboard/fact-checks', labelKey: 'nav.allFactChecks', icon: FileCheck2 },
      { to: '/dashboard/review-queue', labelKey: 'nav.reviewQueue', icon: ListChecks, roles: ['Supervisor', 'Admin'] },
      { to: '/dashboard/articles', labelKey: 'nav.articlesManager', icon: Newspaper },
      { to: '/dashboard/resources', labelKey: 'nav.resourcesManager', icon: BookOpen },
      // Site pages (About, Methodology, Guide, policies) are editorial content,
      // not configuration — grouped with the other content managers rather than
      // buried under Admin/Settings.
      { to: '/dashboard/pages', labelKey: 'nav.sitePages', icon: FileText },
    ],
  },
  {
    titleKey: 'nav.groups.workshops',
    items: [
      { to: '/dashboard/workshops', labelKey: 'nav.workshopsManager', icon: CalendarDays },
      { to: '/dashboard/media', labelKey: 'nav.mediaLibrary', icon: Image },
    ],
  },
  {
    titleKey: 'nav.groups.taxonomy',
    items: [
      { to: '/dashboard/categories', labelKey: 'nav.topics', icon: FolderTree },
      { to: '/dashboard/verdicts', labelKey: 'nav.verdictLabels', icon: ShieldCheck },
      { to: '/dashboard/tags', labelKey: 'nav.tags', icon: Tags },
    ],
  },
  {
    titleKey: 'nav.groups.community',
    items: [
      { to: '/dashboard/comments', labelKey: 'nav.commentModeration', icon: MessageSquare },
      { to: '/dashboard/error-reports', labelKey: 'nav.errorReports', icon: AlertTriangle },
      { to: '/dashboard/contact-messages', labelKey: 'nav.contactMessages', icon: Mail },
    ],
  },
  {
    titleKey: 'nav.groups.communications',
    items: [
      { to: '/dashboard/newsletter', labelKey: 'nav.newsletterSubscribers', icon: Mail },
      { to: '/dashboard/email-templates', labelKey: 'nav.emailTemplates', icon: FileText },
      { to: '/dashboard/send-newsletter', labelKey: 'nav.sendNewsletter', icon: Send },
    ],
  },
  {
    titleKey: 'nav.groups.admin',
    items: [
      { to: '/dashboard/team', labelKey: 'nav.teamAccounts', icon: Users, roles: ['Admin'] },
      { to: '/dashboard/roles-permissions', labelKey: 'nav.rolesPermissions', icon: KeyRound, roles: ['Admin'] },
      { to: '/dashboard/analytics', labelKey: 'nav.analytics', icon: BarChart3 },
      { to: '/dashboard/activity-log', labelKey: 'nav.activityLog', icon: History },
      { to: '/dashboard/chatbot', labelKey: 'nav.aiChatbot', icon: Bot },
      { to: '/dashboard/settings', labelKey: 'nav.settings', icon: Settings, roles: ['Admin'] },
    ],
  },
]
