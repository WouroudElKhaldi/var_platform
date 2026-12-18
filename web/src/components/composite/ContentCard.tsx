import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, Play } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { CoverArt } from '@/components/composite/CoverArt'
import { useMotionPreset } from '@/lib/motion-utils'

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
  /** Stable per-record string used to seed the generated cover art. */
  artSeed?: string
  /** Verdict/category color, painted as a hairline along the card's reading edge. */
  edgeColor?: string
  /** `lead` renders the wide, taller treatment used for a listing's top story. */
  variant?: 'default' | 'lead'
}

// Editorial "text-over-image" treatment: the whole card is the visual, with
// a gradient scrim carrying the title/excerpt at the bottom, rather than the
// older image-then-plain-text-below layout — reads as a magazine cover, not
// a generic blog card. Video items get a play-button overlay + corner badge
// instead of an <img>.
//
// When there's no cover image (currently: every record — see CoverArt.tsx) it
// falls back to generated brand art seeded on `artSeed`, not a flat navy tile,
// so a listing reads as a set of distinct stories rather than a wall of
// identical rectangles.
export function ContentCard({
  to,
  coverImageUrl,
  videoUrl,
  videoLabel,
  title,
  excerpt,
  meta,
  badge,
  artSeed,
  edgeColor,
  variant = 'default',
}: ContentCardProps) {
  const hasVideo = Boolean(videoUrl)
  const isLead = variant === 'lead'
  const { lift } = useMotionPreset()

  return (
    <motion.div {...lift(isLead ? 4 : 7)} className="h-full">
      <Card
        className="group elevate-1 h-full overflow-hidden border-border/70 py-0 transition-shadow duration-300 hover:shadow-[0_18px_44px_-16px_color-mix(in_srgb,var(--brand)_38%,transparent)]"
      >
        <Link
          to={to}
          viewTransition
          className="block h-full outline-none focus-visible:ring-3 focus-visible:-outline-offset-2 focus-visible:ring-ring/50"
        >
          {/* Lead cards sit in a grid cell that spans 2 rows from `lg` up
              (see HomePage/FactCheckListingPage's `lg:row-span-2`) — below
              that they're just wide, not tall, so the fixed ratio fits. At
              `lg`+ a fixed aspect-ratio would stop short of the tall cell
              and leave a gap under the art, so it switches to filling the
              cell's actual height instead. */}
          <div
            className={`relative w-full overflow-hidden bg-brand ${
              isLead ? 'aspect-16/10 lg:aspect-auto lg:h-full' : 'aspect-4/3'
            }`}
          >
            {coverImageUrl ? (
              <img
                src={coverImageUrl}
                alt=""
                loading="lazy"
                className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-107"
              />
            ) : (
              <CoverArt
                seed={artSeed ?? to}
                className="size-full transition-transform duration-700 ease-out group-hover:scale-107"
              />
            )}

            {/* Gradient scrim so the overlaid text stays legible over any image.
                Deepens on hover so the title gains contrast exactly when it's
                being read. */}
            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/88 via-black/25 to-transparent transition-opacity duration-500 group-hover:from-black/92" />

            {/* Gold wash on hover — ties the card to the brand accent without
                tinting the artwork at rest. */}
            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-accent/18 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

            {hasVideo && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="flex size-14 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/40 backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-accent group-hover:ring-accent">
                  <Play
                    aria-hidden
                    className="ms-0.5 size-6 fill-white text-white transition-colors group-hover:fill-accent-foreground group-hover:text-accent-foreground"
                  />
                </span>
              </span>
            )}

            {badge && <div className="absolute start-3 top-3 z-10">{badge}</div>}

            {hasVideo && videoLabel && (
              <span className="absolute end-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase backdrop-blur-sm">
                {videoLabel}
              </span>
            )}

            {/* Affordance mark — appears on hover, points where the card goes. */}
            <span className="pointer-events-none absolute end-3 bottom-3 z-10 flex size-8 translate-y-2 items-center justify-center rounded-full bg-accent text-accent-foreground opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
            </span>

            <div className={`absolute inset-x-0 bottom-0 space-y-1.5 ${isLead ? 'p-6 sm:p-7' : 'p-4'}`}>
              <h3
                className={`text-balance font-heading text-white transition-colors duration-300 group-hover:text-accent ${
                  isLead ? 'line-clamp-3 text-xl sm:text-2xl' : 'line-clamp-2 text-base sm:text-lg'
                }`}
              >
                {title}
              </h3>
              {/* Gold rule that draws in from the reading edge on hover. */}
              <span
                aria-hidden
                className="underline-grow block h-0.5 w-10 rounded-full bg-accent"
              />
              {excerpt && (
                <p className={`text-white/78 ${isLead ? 'line-clamp-3 text-sm sm:text-base' : 'line-clamp-2 text-sm'}`}>
                  {excerpt}
                </p>
              )}
              {meta && <div className="pt-1 text-xs text-white/62">{meta}</div>}
            </div>

            {/* Verdict-colored hairline along the reading edge — a second, quieter
                read of the verdict for anyone scanning a grid at a glance. */}
            {edgeColor && (
              <span
                aria-hidden
                className="absolute inset-y-0 start-0 w-1"
                style={{ backgroundColor: edgeColor }}
              />
            )}
          </div>
        </Link>
      </Card>
    </motion.div>
  )
}
