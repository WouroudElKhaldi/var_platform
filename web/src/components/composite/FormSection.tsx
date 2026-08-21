import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

interface FormSectionProps {
  title: string
  description?: string
  children: ReactNode
  /** Marks the section currently in progress with a static gold rail — no motion. */
  accent?: boolean
  /** Controls scoped to this section (e.g. "Add section"), aligned to the heading's end edge. */
  actions?: ReactNode
}

// No motion — this is the building block of the Fact-Check editor and every
// other dashboard form. Per spec, conversion/work forms stay fast and
// unadorned; motion here would be friction, not polish. `accent` uses a
// logical start-side border (border-s-*) so it lands on the correct edge in
// RTL instead of being pinned to the physical left.
export function FormSection({ title, description, children, accent = false, actions }: FormSectionProps) {
  return (
    <Card className={accent ? 'border-s-4 border-s-accent' : undefined}>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {/* A real heading, not CardTitle's <div> — these are the section
                headings of every dashboard form (Fact-Check editor included),
                so screen-reader users need them in the heading tree. */}
            <h2 className="font-heading text-base leading-snug font-medium text-foreground">{title}</h2>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  )
}
