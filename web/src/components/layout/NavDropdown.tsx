import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, MoveLeft, MoveRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

interface NavDropdownItem {
  to: string
  label: string
  colorDot?: string
  icon?: LucideIcon
}

interface NavDropdownProps {
  label: string
  items: NavDropdownItem[]
  /** Fallback icon for items that don't specify their own (e.g. verdicts, which differentiate by color instead). */
  icon: LucideIcon
  tagline: string
  ctaTitle: string
  ctaBody: string
  ctaLink: string
  ctaTo: string
}

const CLOSE_DELAY_MS = 180
const MAX_STAGGER_INDEX = 6

// Mirrors AboutMegaMenu's layout (icon-chip rows + navy promo panel) so every
// nav dropdown reads as one family. Hover-open, same grace-period pattern as
// AboutMegaMenu — crossing from trigger down into content shouldn't flicker-close it.
export function NavDropdown({ label, items, icon: Icon, tagline, ctaTitle, ctaBody, ctaLink, ctaTo }: NavDropdownProps) {
  const { i18n } = useTranslation()
  const isAr = i18n.language === 'ar'
  const MoveIcon = isAr ? MoveLeft : MoveRight
  const [open, setOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function openNow() {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setOpen(true)
  }
  function closeSoon() {
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS)
  }

  return (
    <div onMouseEnter={openNow} onMouseLeave={closeSoon}>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger className="group flex cursor-pointer items-center gap-1 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-primary data-[state=open]:text-primary">
          {label}
          <ChevronDown className="size-3.5 transition-transform duration-300 group-data-[state=open]:rotate-180" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          sideOffset={12}
          className="w-[min(90vw,560px)] overflow-hidden p-0"
          onMouseEnter={openNow}
          onMouseLeave={closeSoon}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <div className="grid sm:grid-cols-[1.5fr_1fr]">
            <div className="grid max-h-80 gap-1 overflow-y-auto p-3 sm:grid-cols-2">
              {items.map((item, i) => {
                const ItemIcon = item.icon ?? Icon
                return (
                  <motion.div
                    key={item.to}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: Math.min(i, MAX_STAGGER_INDEX) * 0.03 }}
                  >
                    <Link
                      to={item.to}
                      onClick={() => setOpen(false)}
                      className="group/item flex items-start gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted"
                    >
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover/item:bg-accent group-hover/item:text-accent-foreground"
                        style={item.colorDot ? { backgroundColor: `${item.colorDot}1a`, color: item.colorDot } : undefined}
                      >
                        <ItemIcon className="size-4" />
                      </span>
                      <span className="block text-sm font-medium text-foreground">{item.label}</span>
                    </Link>
                  </motion.div>
                )
              })}
            </div>

            {/* bg-sidebar, not bg-primary — --primary flips to gold in dark
                mode, which would make the text-accent CTA link below (gold
                in both themes) disappear against it. --sidebar stays navy
                in both themes. */}
            <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-5 text-sidebar-foreground sm:flex">
              <div
                className="pointer-events-none absolute inset-0 opacity-10"
                style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '18px 18px' }}
              />
              <p className="relative font-heading text-sm text-sidebar-foreground/70">{tagline}</p>
              <div className="relative space-y-1">
                <p className="font-semibold">{ctaTitle}</p>
                <p className="text-sm text-sidebar-foreground/70">{ctaBody}</p>
                <Link
                  to={ctaTo}
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  {ctaLink}
                  <MoveIcon className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
