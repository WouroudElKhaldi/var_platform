import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  BookOpen,
  ChevronDown,
  FileEdit,
  FileText,
  HandCoins,
  MoveLeft,
  MoveRight,
  SearchCheck,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { aboutMenuPaths } from './nav-config'

const ICONS = {
  about: Users,
  methodology: SearchCheck,
  guide: BookOpen,
  funding: HandCoins,
  privacy: ShieldCheck,
  correctionPolicy: FileEdit,
  terms: FileText,
} as const

const ITEMS = (Object.keys(aboutMenuPaths) as (keyof typeof aboutMenuPaths)[]).map((key) => ({
  to: aboutMenuPaths[key],
  key,
  icon: ICONS[key],
}))

const CLOSE_DELAY_MS = 180

export function AboutMegaMenu() {
  const { t, i18n } = useTranslation('nav')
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
          {t('nav.about')}
          <ChevronDown className="size-3.5 transition-transform duration-300 group-data-[state=open]:rotate-180" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          sideOffset={12}
          className="w-[min(90vw,640px)] overflow-hidden p-0"
          onMouseEnter={openNow}
          onMouseLeave={closeSoon}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <div className="grid sm:grid-cols-[1.5fr_1fr]">
            <div className="grid gap-1 p-3 sm:grid-cols-2">
              {ITEMS.map(({ to, key, icon: Icon }, i) => (
                <motion.div key={to} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, delay: i * 0.03 }}>
                  <Link
                    to={to}
                    onClick={() => setOpen(false)}
                    className="group/item flex items-start gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover/item:bg-accent group-hover/item:text-accent-foreground">
                      <Icon className="size-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-medium text-foreground">{t(`aboutMenu.items.${key}.title`)}</span>
                      <span className="block text-xs text-muted-foreground">{t(`aboutMenu.items.${key}.description`)}</span>
                    </span>
                  </Link>
                </motion.div>
              ))}
            </div>

            {/* bg-sidebar, not bg-primary — see NavDropdown.tsx for why
                (--primary flips to gold in dark mode, colliding with the
                gold text-accent CTA link below). */}
            <div className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-5 text-sidebar-foreground sm:flex">
              <div
                className="pointer-events-none absolute inset-0 opacity-10"
                style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '18px 18px' }}
              />
              <p className="relative font-heading text-sm text-sidebar-foreground/70">{t('aboutMenu.tagline')}</p>
              <div className="relative space-y-1">
                <p className="font-semibold">{t('aboutMenu.ctaTitle')}</p>
                <p className="text-sm text-sidebar-foreground/70">{t('aboutMenu.ctaBody')}</p>
                <Link
                  to="/contact"
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  {t('aboutMenu.ctaLink')}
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
