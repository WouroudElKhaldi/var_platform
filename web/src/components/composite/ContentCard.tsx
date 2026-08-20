import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Play } from 'lucide-react'
import { Card } from '@/components/ui/card'

interface ContentCardProps {
  to: string
  coverImageUrl?: string | null
  videoUrl?: string | null
  /** Translated "Video" label for the corner badge — kept translation-agnostic like title/excerpt. */
  videoLabel?: string
  title: string
  excerpt?: string | null
  meta?: ReactNode
  badge?: ReactNode
}

// Editorial "text-over-image" treatment: the whole card is the visual, with
// a gradient scrim carrying the title/excerpt at the bottom, rather than the
// older image-then-plain-text-below layout — reads as a magazine cover, not
// a generic blog card. Video items get a play-button overlay + corner badge
// instead of an <img>; there's no thumbnail generation yet, so the same
// navy/gold placeholder treatment stands in behind the play button.
export function ContentCard({ to, coverImageUrl, videoUrl, videoLabel, title, excerpt, meta, badge }: ContentCardProps) {
  const hasVideo = Boolean(videoUrl)

  return (
    <Card className="group overflow-hidden border-s-4 border-s-accent py-0 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-primary/15">
      <Link
        to={to}
        viewTransition
        className="block outline-none focus-visible:ring-3 focus-visible:-outline-offset-2 focus-visible:ring-ring/50"
      >
        <div className="relative aspect-4/3 w-full overflow-hidden bg-primary">
          {coverImageUrl ? (
            <img
              src={coverImageUrl}
              alt=""
              className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="flex size-full items-center justify-center bg-linear-to-br from-primary to-primary/70">
              <span className="font-heading text-4xl text-secondary/25 transition-transform duration-500 group-hover:scale-110">
                VAR
              </span>
            </div>
          )}

          {/* Gradient scrim so the overlaid text stays legible over any image. */}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-transparent" />

          {hasVideo && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/40 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
                <Play aria-hidden className="ms-0.5 size-6 fill-white text-white" />
              </span>
            </span>
          )}

          {badge && <div className="absolute start-3 top-3">{badge}</div>}
          {hasVideo && videoLabel && (
            <span className="absolute end-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase backdrop-blur-sm">
              {videoLabel}
            </span>
          )}

          <div className="absolute inset-x-0 bottom-0 space-y-1 p-4">
            <h3 className="line-clamp-2 text-balance font-heading text-base text-white transition-colors group-hover:text-secondary sm:text-lg">
              {title}
            </h3>
            {excerpt && <p className="line-clamp-2 text-sm text-white/75">{excerpt}</p>}
            {meta && <div className="pt-1 text-xs text-white/60">{meta}</div>}
          </div>
        </div>
      </Link>
    </Card>
  )
}
