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
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        {eyebrow && (
          // Brand gold (--accent) is ~2:1 against white — fails WCAG 1.4.3 for text.
          // Darkened here for the text role only; the divider below stays full
          // brand gold since a decorative rule is judged at the 3:1 non-text
          // threshold, which it clears. Dark mode keeps the brighter gold since
          // it already reads ~9:1 against the near-black surface there.
          <p className="mb-1 text-xs font-semibold tracking-wide text-[#7a6430] uppercase dark:text-accent">
            {eyebrow}
          </p>
        )}
        <h1 className="font-heading text-2xl text-foreground">{title}</h1>
        <div aria-hidden className="mt-2 h-px w-12 bg-accent" />
        {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}
