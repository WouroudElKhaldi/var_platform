import type { LucideIcon } from 'lucide-react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

interface StatCardProps {
  label: string
  value: string | number
  icon?: LucideIcon
  hint?: string
  /** 'attention' flags a stat that needs the viewer's action (e.g. pending review counts). */
  tone?: 'neutral' | 'attention'
  trend?: { direction: 'up' | 'down'; label: string }
}

// No entrance motion — see PageHeader.tsx for why. The one place stat
// *numbers* get real motion is the public verdict-count widget's count-up
// (AnimatedCounter, triggered on scroll-into-view), not this dashboard card.
// Static depth instead: a faint tone-matched gradient wash + a thin accent
// rail along the bottom edge, so a row of these reads as more than flat
// white tiles without any hover/entrance effect doing the work.
export function StatCard({ label, value, icon: Icon, hint, tone = 'neutral', trend }: StatCardProps) {
  const attention = tone === 'attention'
  const TrendIcon = trend?.direction === 'up' ? ArrowUp : ArrowDown

  return (
    <Card
      className={`relative overflow-hidden ${
        attention
          ? 'border-highlight/30 bg-linear-to-br from-highlight/[0.04] to-transparent'
          : 'bg-linear-to-br from-primary/[0.03] to-transparent'
      }`}
    >
      <div
        aria-hidden
        className={`absolute inset-x-0 bottom-0 h-0.5 ${attention ? 'bg-highlight/50' : 'bg-accent/40'}`}
      />
      <CardContent className="flex items-center gap-4 p-4">
        {Icon && (
          <div
            aria-hidden
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 ${
              attention ? 'bg-highlight/10 text-highlight ring-highlight/15' : 'bg-primary/10 text-primary ring-primary/10'
            }`}
          >
            <Icon className="size-5" />
          </div>
        )}
        <div className="flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-2xl font-semibold text-foreground">{value}</p>
            {trend && (
              <span
                className={`flex items-center gap-0.5 text-xs font-medium ${
                  // --highlight is ~3.3:1 on white — enough for the icon (a
                  // graphic, 3:1 threshold) but not for the text next to it
                  // (needs 4.5:1), so the label uses a darkened shade of it.
                  trend.direction === 'up' ? 'text-[#be3c01] dark:text-highlight' : 'text-muted-foreground'
                }`}
              >
                <TrendIcon aria-hidden className="size-3" />
                {trend.label}
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{label}</p>
          {hint && <p className="text-xs text-muted-foreground/70">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
