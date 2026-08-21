import type { LucideIcon } from 'lucide-react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { motion } from 'motion/react'
import { Card, CardContent } from '@/components/ui/card'
import { useMotionPreset } from '@/lib/motion-utils'

interface StatCardProps {
  label: string
  value: string | number
  icon?: LucideIcon
  hint?: string
  /** 'attention' flags a stat that needs the viewer's action (e.g. pending review counts). */
  tone?: 'neutral' | 'attention'
  trend?: { direction: 'up' | 'down'; label: string }
  /** Optional click target — makes the whole tile a shortcut into its queue. */
  onClick?: () => void
}

// The dashboard stays motion-restrained by spec — no entrance animation on
// shared furniture. What it gets instead is *response*: the tile reacts to the
// pointer (lift + icon rotation + rail brightening) so a stat row feels like a
// set of controls rather than a wall of printed numbers. That's the difference
// between "a work program" and a tool that feels alive to use, without adding
// ambient animation that would distract during actual editorial work.
export function StatCard({ label, value, icon: Icon, hint, tone = 'neutral', trend, onClick }: StatCardProps) {
  const attention = tone === 'attention'
  const TrendIcon = trend?.direction === 'up' ? ArrowUp : ArrowDown
  const { lift } = useMotionPreset()

  const interactive = Boolean(onClick)

  return (
    <motion.div {...(interactive ? lift(4) : {})}>
      <Card
        onClick={onClick}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onClick?.()
                }
              }
            : undefined
        }
        className={`group relative overflow-hidden transition-all duration-300 ${
          interactive ? 'cursor-pointer hover:border-accent/50 hover:elevate-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none' : ''
        } ${
          attention
            ? 'border-highlight/30 bg-linear-to-br from-highlight/5 to-transparent'
            : 'bg-linear-to-br from-primary/3 to-transparent'
        }`}
      >
        {/* Bottom rail — the tile's tone in one stroke. Extends to full width
            and brightens on hover, so the card confirms it's interactive. */}
        <div
          aria-hidden
          className={`absolute inset-x-0 bottom-0 h-0.5 origin-left transition-all duration-500 rtl:origin-right ${
            attention ? 'bg-highlight/60 group-hover:bg-highlight' : 'bg-accent/40 group-hover:bg-accent'
          }`}
        />

        <CardContent className="flex items-center gap-4 p-4">
          {Icon && (
            <div
              aria-hidden
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 transition-all duration-300 group-hover:scale-108 ${
                attention
                  ? 'bg-highlight/10 text-highlight ring-highlight/15'
                  : 'bg-primary/10 text-primary ring-primary/10 group-hover:bg-accent/15 group-hover:text-accent-text group-hover:ring-accent/25'
              }`}
            >
              <Icon className="size-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-heading text-2xl text-foreground tabular-nums">{value}</p>
              {trend && (
                <span
                  className={`flex items-center gap-0.5 text-xs font-medium ${
                    // --highlight is ~3.3:1 on white — enough for the icon (a
                    // graphic, 3:1 threshold) but not for the text next to it
                    // (needs 4.5:1), so the label uses the text-safe token.
                    trend.direction === 'up' ? 'text-highlight-text' : 'text-muted-foreground'
                  }`}
                >
                  <TrendIcon aria-hidden className="size-3" />
                  {trend.label}
                </span>
              )}
            </div>
            <p className="truncate text-sm text-muted-foreground">{label}</p>
            {hint && <p className="truncate text-xs text-muted-foreground/70">{hint}</p>}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
