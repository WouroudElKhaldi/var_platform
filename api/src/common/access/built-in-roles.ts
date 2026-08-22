import { ACTIONS, AREAS, actionKey, expandAreaGrant, type AccessLevel } from './catalog';

/**
 * The roles VAR ships with.
 *
 * What "built-in" means here, precisely:
 *
 * - **Fixed identity.** They can't be renamed or deleted, so the system always
 *   has known anchors and an admin can't leave it with no roles at all.
 * - **Fully editable permissions.** Everything below is a *starting point*, not
 *   a definition. An admin can give Trainee the right to publish, or take
 *   publishing away from Editor and leave them on drafts only.
 *
 * That split matters: nothing in the codebase branches on a role's name, so a
 * role means exactly what is ticked for it. These names are labels for humans;
 * the permission set is the actual behaviour.
 *
 * Custom roles beyond these can still be created and are fully deletable.
 */

export interface BuiltInRole {
  name: string;
  descriptionAr: string;
  descriptionEn: string;
  /** Starting access per area. Anything unlisted starts at 'none'. */
  areas: Record<string, AccessLevel>;
  /** Starting actions. */
  actions: string[];
  /**
   * product.md's Trainee/Intern rule: content authored under this role is
   * permanently barred from publication, regardless of permissions.
   *
   * Deliberately NOT a permission — it's a property of the role that gets
   * snapshotted onto each record at creation. Granting this role
   * `content.publish` lets it publish *other* people's work and its own
   * future work if the flag is later cleared, but can never retroactively
   * release content already written under it.
   */
  barsPublication?: boolean;
}

/** Everything, at edit level — used for Admin. */
function fullAccess(): Record<string, AccessLevel> {
  return Object.fromEntries(
    AREAS.map((a) => [a.key, a.viewOnly ? 'view' : 'edit'] as const),
  ) as Record<string, AccessLevel>;
}

export const BUILT_IN_ROLES: BuiltInRole[] = [
  {
    name: 'Admin',
    descriptionAr: 'صلاحية كاملة على المنصة، بما في ذلك الأدوار والصلاحيات',
    descriptionEn: 'Full access, including roles and permissions',
    areas: fullAccess(),
    actions: ACTIONS.map((a) => a.key),
  },
  {
    // The NGO's operational lead, as distinct from Admin (the technical owner).
    // Starts with everything, which currently makes it identical to Admin — the
    // difference is intended to be organisational rather than technical, and an
    // admin can narrow it (typically by removing Settings and the AI assistant)
    // without touching Admin itself.
    name: 'Manager',
    descriptionAr: 'مدير المنصة — صلاحية كاملة على المحتوى والفريق والإعدادات',
    descriptionEn: 'Platform manager — full access to content, team and settings',
    areas: fullAccess(),
    actions: ACTIONS.map((a) => a.key),
  },
  {
    name: 'Supervisor',
    descriptionAr: 'يسند البلاغات، يراجع العمل ويعتمده وينشره',
    descriptionEn: 'Assigns reports, reviews work, approves and publishes it',
    areas: {
      home: 'view', activity_log: 'view', analytics: 'view',
      submissions: 'edit', fact_checks: 'edit', review_queue: 'edit',
      articles: 'edit', resources: 'edit', media: 'edit',
      workshops: 'edit',
      categories: 'view', verdicts: 'view', tags: 'view',
      comments: 'edit', error_reports: 'edit',
      contact_messages: 'view',
      team: 'view',
    },
    actions: [
      'submissions.view_all', 'submissions.assign', 'submissions.convert',
      'content.edit_others', 'content.review', 'content.approve',
      'content.publish', 'content.unpublish',
      'comments.moderate',
    ],
  },
  {
    name: 'Editor',
    descriptionAr: 'يكتب التحقّقات والمقالات، وتتطلب موافقة المشرف للنشر',
    descriptionEn: 'Writes fact-checks and articles; publishing needs a supervisor',
    areas: {
      home: 'view',
      submissions: 'edit', fact_checks: 'edit', articles: 'edit',
      resources: 'edit', media: 'edit',
      categories: 'view', verdicts: 'view', tags: 'view',
      workshops: 'view',
    },
    // Deliberately no content.publish — an Editor drafts, a Supervisor
    // publishes. Ticking it here is exactly the kind of change an admin is
    // meant to be able to make.
    actions: ['submissions.view_all', 'submissions.convert'],
  },
  {
    name: 'Researcher',
    descriptionAr: 'يجمع الأدلة ويكتب المسودات دون صلاحية نشر',
    descriptionEn: 'Gathers evidence and drafts, without publishing rights',
    areas: {
      home: 'view',
      submissions: 'edit', fact_checks: 'edit', media: 'edit',
      // Reads published work for context and prior art before starting a new
      // check — researching without seeing what VAR already covered wastes time.
      articles: 'view', resources: 'edit', workshops: 'view',
      categories: 'view', verdicts: 'view', tags: 'view',
    },
    // Can pick up any report and turn it into a draft — that's the job. Review,
    // approval and publishing stay with the Supervisor.
    actions: ['submissions.view_all', 'submissions.convert'],
  },
  {
    name: 'Translator',
    descriptionAr: 'يترجم المحتوى بين العربية والإنجليزية دون تغيير الأحكام',
    descriptionEn: 'Translates content between Arabic and English',
    areas: {
      home: 'view',
      fact_checks: 'edit', articles: 'edit', static_pages: 'edit',
      // Needs the resource library (guides get translated too) and the media
      // library, since captions and alt text are part of the translation.
      resources: 'edit', media: 'view', workshops: 'view',
      categories: 'view', verdicts: 'view', tags: 'view',
    },
    // Editing others' text is the job. Never review, approve or publish — a
    // translator changes wording, not verdicts.
    actions: ['content.edit_others'],
  },
  {
    name: 'Moderator',
    descriptionAr: 'يدير التعليقات وبلاغات الأخطاء ورسائل التواصل',
    descriptionEn: 'Handles comments, error reports and the contact inbox',
    areas: {
      home: 'view',
      comments: 'edit', error_reports: 'edit',
      // The contact inbox is the same kind of work — public messages needing a
      // human response — so it sits with the same role rather than escalating.
      contact_messages: 'edit',
      // Reads the fact-check a comment or correction is about; without this,
      // moderating a report means judging it with no context.
      fact_checks: 'view', articles: 'view',
    },
    actions: ['comments.moderate'],
  },
  {
    name: 'Communications Officer',
    descriptionAr: 'يدير النشرة البريدية وقوالب البريد ورسائل التواصل',
    descriptionEn: 'Runs the newsletter, email templates and the contact inbox',
    areas: {
      home: 'view',
      contact_messages: 'edit', newsletter: 'edit',
      send_newsletter: 'edit', email_templates: 'edit',
      static_pages: 'edit',
      // Reads the content being promoted, and the numbers behind a campaign.
      fact_checks: 'view', articles: 'view', resources: 'view',
      workshops: 'view', media: 'edit', analytics: 'view',
    },
    actions: ['newsletter.send'],
  },
  {
    name: 'Trainee',
    descriptionAr: 'يعمل على البلاغات المسندة إليه فقط؛ لا يُنشر عمله',
    descriptionEn: 'Works only on assigned reports; their work is never published',
    areas: {
      home: 'view',
      submissions: 'edit', fact_checks: 'edit', media: 'edit',
      categories: 'view', verdicts: 'view', tags: 'view',
    },
    // No submissions.view_all — a Trainee sees only what is assigned to them.
    actions: [],
    barsPublication: true,
  },
  {
    name: 'Observer',
    descriptionAr: 'اطّلاع فقط — للمانحين وأعضاء مجلس الإدارة',
    descriptionEn: 'Read-only access, for funders and board members',
    areas: Object.fromEntries(
      AREAS.filter((a) => a.group !== 'admin').map((a) => [a.key, 'view'] as const),
    ) as Record<string, AccessLevel>,
    actions: [],
  },
];

/** Flattens a built-in role's starting grants into permission keys. */
export function keysForBuiltInRole(role: BuiltInRole): string[] {
  const keys = new Set<string>();
  for (const [area, level] of Object.entries(role.areas)) {
    for (const key of expandAreaGrant(area, level)) keys.add(key);
  }
  for (const action of role.actions) keys.add(actionKey(action));
  return [...keys];
}
