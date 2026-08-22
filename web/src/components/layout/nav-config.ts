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

/**
 * A plain public link — the footer's About column, and anything else on the
 * public site. Deliberately separate from NavItem: public links have no access
 * area, and sharing one type meant either an optional area on dashboard items
 * (defeating the guard) or a meaningless one on footer links.
 */
export interface PublicLink {
  to: string
  labelKey: string
}

/** A dashboard nav item. Always governed by an access area. */
export interface NavItem {
  to: string
  labelKey: string
  icon?: LucideIcon
  /**
   * The access area governing this page. The sidebar hides an item the caller
   * has no 'view' on, and the route guard refuses it.
   *
   * Deliberately an area, not a list of role names. Gating on names meant that
   * granting a new role access to a page still left the page invisible, because
   * the sidebar was matching the literal string "Supervisor" — the exact
   * coupling the configurable permission system exists to remove.
   */
  area: string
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

export const footerAboutLinks: PublicLink[] = [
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
    items: [{ to: '/dashboard', labelKey: 'nav.dashboardHome', icon: LayoutDashboard, area: 'home' }],
  },
  {
    titleKey: 'nav.groups.editorial',
    items: [
      { to: '/dashboard/submissions', labelKey: 'nav.submissionInbox', icon: Inbox, area: 'submissions' },
      { to: '/dashboard/fact-checks', labelKey: 'nav.allFactChecks', icon: FileCheck2, area: 'fact_checks' },
      { to: '/dashboard/review-queue', labelKey: 'nav.reviewQueue', icon: ListChecks, area: 'review_queue' },
      { to: '/dashboard/articles', labelKey: 'nav.articlesManager', icon: Newspaper, area: 'articles' },
      { to: '/dashboard/resources', labelKey: 'nav.resourcesManager', icon: BookOpen, area: 'resources' },
      // Site pages (About, Methodology, Guide, policies) are editorial content,
      // not configuration — grouped with the other content managers rather than
      // buried under Admin/Settings.
      { to: '/dashboard/pages', labelKey: 'nav.sitePages', icon: FileText, area: 'static_pages' },
    ],
  },
  {
    titleKey: 'nav.groups.workshops',
    items: [
      { to: '/dashboard/workshops', labelKey: 'nav.workshopsManager', icon: CalendarDays, area: 'workshops' },
      { to: '/dashboard/media', labelKey: 'nav.mediaLibrary', icon: Image, area: 'media' },
    ],
  },
  {
    titleKey: 'nav.groups.taxonomy',
    items: [
      { to: '/dashboard/categories', labelKey: 'nav.topics', icon: FolderTree, area: 'categories' },
      { to: '/dashboard/verdicts', labelKey: 'nav.verdictLabels', icon: ShieldCheck, area: 'verdicts' },
      { to: '/dashboard/tags', labelKey: 'nav.tags', icon: Tags, area: 'tags' },
    ],
  },
  {
    titleKey: 'nav.groups.community',
    items: [
      { to: '/dashboard/comments', labelKey: 'nav.commentModeration', icon: MessageSquare, area: 'comments' },
      { to: '/dashboard/error-reports', labelKey: 'nav.errorReports', icon: AlertTriangle, area: 'error_reports' },
      { to: '/dashboard/contact-messages', labelKey: 'nav.contactMessages', icon: Mail, area: 'contact_messages' },
    ],
  },
  {
    titleKey: 'nav.groups.communications',
    items: [
      { to: '/dashboard/newsletter', labelKey: 'nav.newsletterSubscribers', icon: Mail, area: 'newsletter' },
      { to: '/dashboard/email-templates', labelKey: 'nav.emailTemplates', icon: FileText, area: 'email_templates' },
      { to: '/dashboard/send-newsletter', labelKey: 'nav.sendNewsletter', icon: Send, area: 'send_newsletter' },
    ],
  },
  {
    titleKey: 'nav.groups.admin',
    items: [
      { to: '/dashboard/team', labelKey: 'nav.teamAccounts', icon: Users, area: 'team' },
      { to: '/dashboard/roles-permissions', labelKey: 'nav.rolesPermissions', icon: KeyRound, area: 'roles_permissions' },
      { to: '/dashboard/analytics', labelKey: 'nav.analytics', icon: BarChart3, area: 'analytics' },
      { to: '/dashboard/activity-log', labelKey: 'nav.activityLog', icon: History, area: 'activity_log' },
      { to: '/dashboard/chatbot', labelKey: 'nav.aiChatbot', icon: Bot, area: 'ai_assistant' },
      { to: '/dashboard/settings', labelKey: 'nav.settings', icon: Settings, area: 'settings' },
    ],
  },
]
