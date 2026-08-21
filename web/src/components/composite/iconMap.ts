import {
  Ban,
  BookOpen,
  Building2,
  Cookie,
  Database,
  Eye,
  FileCheck2,
  FileText,
  Flag,
  Inbox,
  Landmark,
  ListChecks,
  Lock,
  Mail,
  Quote,
  RefreshCw,
  Scale,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tags,
  Target,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'

/**
 * Icons referenced by *name* from editable content (mocks/data/static-pages.json).
 *
 * Deliberately a fixed allowlist rather than a dynamic import of all of
 * lucide-react: content is admin-editable, so an arbitrary string must never be
 * able to pull in an unbounded module, and the dashboard's icon picker needs a
 * finite, curated set to offer. Anything unrecognised falls back to FileText
 * instead of rendering nothing.
 */
export const CONTENT_ICONS: Record<string, LucideIcon> = {
  Ban,
  BookOpen,
  Building2,
  Cookie,
  Database,
  Eye,
  FileCheck2,
  FileText,
  Flag,
  Inbox,
  Landmark,
  ListChecks,
  Lock,
  Mail,
  Quote,
  RefreshCw,
  Scale,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tags,
  Target,
  UserCheck,
  Users,
}

/** Names offered by the dashboard's icon picker, in a sensible browsing order. */
export const CONTENT_ICON_NAMES = Object.keys(CONTENT_ICONS).sort()

export function resolveContentIcon(name: string | undefined): LucideIcon {
  return (name && CONTENT_ICONS[name]) || FileText
}
