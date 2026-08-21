import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: string
  eyebrow?: string
  actions?: ReactNode
}

// No motion — used on every dashboard page and most public pages. The motion
// spec reserves "wow" for a short, named list of signature moments (hero,
// verdict badges, fact-check detail reveal); shared page furniture like this
// stays calm everywhere, per spec. Visual weight comes from static craft
// instead: the brand display face + a gold masthead rule, not animation.
export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  return (
    <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          // text-accent-text, not text-accent: brand gold is ~2:1 on white and
          // fails WCAG 1.4.3 for text. The token darkens in light mode and
          // brightens in dark mode. The divider below stays full brand gold —
          // a decorative rule is judged at the 3:1 non-text threshold, which
          // it clears.
          <p className="mb-1.5 text-xs font-semibold tracking-[0.14em] text-accent-text uppercase">{eyebrow}</p>
        )}
        <h1 className="text-balance font-heading text-2xl text-foreground sm:text-[1.75rem]">{title}</h1>
        {/* Two-tone rule: a solid gold stub that fades out, rather than a flat
            bar — gives the masthead a direction that matches reading order. */}
        {/* Tailwind has no logical gradient direction, so RTL flips it explicitly. */}
        <div
          aria-hidden
          className="mt-2.5 h-0.5 w-16 rounded-full bg-linear-to-r from-accent to-accent/0 rtl:bg-linear-to-l"
        />
        {description && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}
