/**
 * The access catalogue — the single source of truth for what can be permitted.
 *
 * Two deliberate properties:
 *
 * 1. **It lives in code, not the database.** These keys are what the guards
 *    actually check, so an admin inventing a new one through the UI would
 *    create a permission that reads as grantable and means nothing. The seed
 *    pushes this catalogue into the `permissions` table; nothing writes back.
 *
 * 2. **Nothing here is tied to a role.** Roles are just names with a set of
 *    these keys attached. No code anywhere branches on a role's name, so
 *    "Trainee" means exactly what an admin has ticked for it and nothing more.
 *
 * Two kinds of entry:
 *
 * - **AREA** — a dashboard section, granted at `none | view | edit`. In this
 *   app a page and its underlying feature are the same thing (the Submissions
 *   page *is* the submissions feature), so one control governs both rather
 *   than two that could contradict each other.
 *
 * - **ACTION** — something that isn't "editing": publishing, approving,
 *   assigning, moderating. These are the levers an NGO actually wants to move
 *   between roles independently of who can edit what.
 */

export type AccessLevel = 'none' | 'view' | 'edit';

export interface AreaDefinition {
  /** Stable key. Also the dashboard route segment where one exists. */
  key: string;
  /** Route path this area gates, for the frontend's route guard. */
  route: string;
  group: AreaGroup;
  labelAr: string;
  labelEn: string;
  /** Areas that are inherently read-only — no meaningful "edit" level. */
  viewOnly?: boolean;
}

export interface ActionDefinition {
  key: string;
  /** The area this action belongs to, for grouping in the matrix UI. */
  area: string;
  group: AreaGroup;
  labelAr: string;
  labelEn: string;
  /** Shown in the UI as a warning when the action is consequential. */
  sensitive?: boolean;
}

export type AreaGroup =
  | 'overview'
  | 'editorial'
  | 'workshops'
  | 'taxonomy'
  | 'community'
  | 'communications'
  | 'admin';

/* ------------------------------------------------------------------ *
 * Areas — one per dashboard section
 * ------------------------------------------------------------------ */

export const AREAS: AreaDefinition[] = [
  { key: 'home', route: '/dashboard', group: 'overview', labelAr: 'الرئيسية', labelEn: 'Dashboard home', viewOnly: true },
  { key: 'analytics', route: '/dashboard/analytics', group: 'overview', labelAr: 'التحليلات', labelEn: 'Analytics', viewOnly: true },
  { key: 'activity_log', route: '/dashboard/activity-log', group: 'overview', labelAr: 'سجل النشاط', labelEn: 'Activity log', viewOnly: true },

  { key: 'submissions', route: '/dashboard/submissions', group: 'editorial', labelAr: 'البلاغات', labelEn: 'Submissions' },
  { key: 'fact_checks', route: '/dashboard/fact-checks', group: 'editorial', labelAr: 'التحقّقات', labelEn: 'Fact-checks' },
  { key: 'review_queue', route: '/dashboard/review-queue', group: 'editorial', labelAr: 'قائمة المراجعة', labelEn: 'Review queue' },
  { key: 'articles', route: '/dashboard/articles', group: 'editorial', labelAr: 'المقالات', labelEn: 'Articles' },
  { key: 'resources', route: '/dashboard/resources', group: 'editorial', labelAr: 'المصادر', labelEn: 'Resources' },
  { key: 'media', route: '/dashboard/media', group: 'editorial', labelAr: 'الوسائط', labelEn: 'Media library' },

  { key: 'workshops', route: '/dashboard/workshops', group: 'workshops', labelAr: 'ورش العمل', labelEn: 'Workshops' },

  { key: 'categories', route: '/dashboard/categories', group: 'taxonomy', labelAr: 'الموضوعات', labelEn: 'Topics' },
  { key: 'verdicts', route: '/dashboard/verdicts', group: 'taxonomy', labelAr: 'التصنيفات', labelEn: 'Verdict labels' },
  { key: 'tags', route: '/dashboard/tags', group: 'taxonomy', labelAr: 'الوسوم', labelEn: 'Tags' },

  { key: 'comments', route: '/dashboard/comments', group: 'community', labelAr: 'التعليقات', labelEn: 'Comments' },
  { key: 'error_reports', route: '/dashboard/error-reports', group: 'community', labelAr: 'بلاغات الأخطاء', labelEn: 'Error reports' },

  { key: 'contact_messages', route: '/dashboard/contact-messages', group: 'communications', labelAr: 'رسائل التواصل', labelEn: 'Contact messages' },
  { key: 'newsletter', route: '/dashboard/newsletter', group: 'communications', labelAr: 'المشتركون', labelEn: 'Newsletter subscribers' },
  { key: 'send_newsletter', route: '/dashboard/send-newsletter', group: 'communications', labelAr: 'إرسال نشرة', labelEn: 'Send newsletter' },
  { key: 'email_templates', route: '/dashboard/email-templates', group: 'communications', labelAr: 'قوالب البريد', labelEn: 'Email templates' },

  { key: 'static_pages', route: '/dashboard/pages', group: 'admin', labelAr: 'صفحات الموقع', labelEn: 'Site pages' },
  { key: 'team', route: '/dashboard/team', group: 'admin', labelAr: 'الفريق', labelEn: 'Team accounts' },
  // Gating access to the permissions screen is itself a permission — requested
  // explicitly, and the thing that makes delegation possible without handing
  // over full admin.
  { key: 'roles_permissions', route: '/dashboard/roles-permissions', group: 'admin', labelAr: 'الأدوار والصلاحيات', labelEn: 'Roles & permissions' },
  { key: 'settings', route: '/dashboard/settings', group: 'admin', labelAr: 'الإعدادات', labelEn: 'Settings' },
  { key: 'ai_assistant', route: '/dashboard/chatbot', group: 'admin', labelAr: 'المساعد الذكي', labelEn: 'AI assistant' },
];

/* ------------------------------------------------------------------ *
 * Actions — things that aren't "editing"
 * ------------------------------------------------------------------ */

export const ACTIONS: ActionDefinition[] = [
  // Reports
  { key: 'submissions.view_all', area: 'submissions', group: 'editorial', labelAr: 'عرض جميع البلاغات', labelEn: 'See all reports (not only assigned)' },
  { key: 'submissions.assign', area: 'submissions', group: 'editorial', labelAr: 'إسناد البلاغات', labelEn: 'Assign reports to others' },
  { key: 'submissions.convert', area: 'submissions', group: 'editorial', labelAr: 'تحويل بلاغ إلى مسودة', labelEn: 'Start a draft from a report' },

  // Content lifecycle — the levers most worth moving between roles.
  { key: 'content.edit_others', area: 'fact_checks', group: 'editorial', labelAr: 'تعديل عمل الآخرين', labelEn: "Edit others' drafts" },
  { key: 'content.review', area: 'fact_checks', group: 'editorial', labelAr: 'مراجعة المحتوى', labelEn: 'Review content' },
  { key: 'content.approve', area: 'fact_checks', group: 'editorial', labelAr: 'اعتماد المحتوى', labelEn: 'Approve content' },
  {
    key: 'content.publish',
    area: 'fact_checks',
    group: 'editorial',
    labelAr: 'نشر المحتوى',
    labelEn: 'Publish content',
    sensitive: true,
  },
  { key: 'content.unpublish', area: 'fact_checks', group: 'editorial', labelAr: 'إلغاء النشر', labelEn: 'Unpublish content', sensitive: true },

  // Community
  { key: 'comments.moderate', area: 'comments', group: 'community', labelAr: 'إدارة التعليقات', labelEn: 'Approve or hide comments' },

  // Communications
  { key: 'newsletter.send', area: 'send_newsletter', group: 'communications', labelAr: 'إرسال النشرة', labelEn: 'Send a newsletter', sensitive: true },

  // Administration
  { key: 'team.assign_roles', area: 'team', group: 'admin', labelAr: 'إسناد الأدوار', labelEn: 'Assign roles to people', sensitive: true },
  {
    key: 'permissions.manage',
    area: 'roles_permissions',
    group: 'admin',
    labelAr: 'تعديل صلاحيات الأدوار',
    labelEn: "Change what roles can do",
    sensitive: true,
  },
];

/* ------------------------------------------------------------------ *
 * Key helpers
 * ------------------------------------------------------------------ */

/** Permission key for an area at a given level, e.g. `area:submissions:edit`. */
export function areaKey(area: string, level: Exclude<AccessLevel, 'none'>): string {
  return `area:${area}:${level}`;
}

/** Permission key for an action, e.g. `action:content.publish`. */
export function actionKey(action: string): string {
  return `action:${action}`;
}

/** Every key in the catalogue, in a stable order. */
export function allPermissionKeys(): string[] {
  const keys: string[] = [];
  for (const area of AREAS) {
    keys.push(areaKey(area.key, 'view'));
    if (!area.viewOnly) keys.push(areaKey(area.key, 'edit'));
  }
  for (const action of ACTIONS) keys.push(actionKey(action.key));
  return keys;
}

/**
 * Expands a grant into the keys it implies.
 *
 * `edit` implies `view`: a role that can change something must be able to open
 * the screen it changes it on. Storing both makes every check a plain set
 * lookup, rather than each call site remembering the implication.
 */
export function expandAreaGrant(area: string, level: AccessLevel): string[] {
  if (level === 'none') return [];
  if (level === 'view') return [areaKey(area, 'view')];
  return [areaKey(area, 'view'), areaKey(area, 'edit')];
}

/** Reads a role's level for one area back out of its flat key set. */
export function levelForArea(area: string, held: Set<string> | string[]): AccessLevel {
  const set = held instanceof Set ? held : new Set(held);
  if (set.has(areaKey(area, 'edit'))) return 'edit';
  if (set.has(areaKey(area, 'view'))) return 'view';
  return 'none';
}
