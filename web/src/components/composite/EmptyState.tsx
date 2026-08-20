import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: React.ReactNode
  /** 'public' gets the on-brand gold/navy treatment for site listings; 'default' (dashboard) stays neutral. */
  variant?: 'default' | 'public'
}

// No motion — appears in both dashboard tables and public listings; calm
// everywhere per spec.
export function EmptyState({ icon: Icon, title, description, action, variant = 'default' }: EmptyStateProps) {
  const isPublic = variant === 'public'
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center ${
        isPublic ? 'border-accent/40' : 'border-border'
      }`}
    >
      {Icon && isPublic && (
        <div aria-hidden className="mb-2 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon className="size-6" />
        </div>
      )}
      {Icon && !isPublic && <Icon aria-hidden className="mb-2 size-8 text-muted-foreground" />}
      <p className="font-medium text-foreground">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  )
}
