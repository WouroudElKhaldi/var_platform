import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router-dom'
import {
  Menu,
  Search,
  ShieldCheck,
  Landmark,
  TrendingUp,
  BookMarked,
  Cpu,
  FlaskConical,
  Trophy,
  Palette,
  LayoutGrid,
  HeartPulse,
  Leaf,
  Tag,
  type LucideIcon,
} from 'lucide-react'
import { useSession } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { LanguageToggle } from '@/components/LanguageToggle'
import { ThemeToggle } from '@/components/ThemeToggle'
import { SearchCommand } from '@/components/SearchCommand'
import { NavDropdown } from './NavDropdown'
import { AboutMegaMenu } from './AboutMegaMenu'
import { publicNavItems, aboutMenuItemKeys, aboutMenuPaths } from './nav-config'
import { useCategories, useVerdicts } from '@/features/taxonomy/hooks/useTaxonomy'
import logoNavy from '@/assets/brand/logo-en-navy.png'
import logoNavyAr from '@/assets/brand/logo-ar-navy.png'

// Keyed by category slug (web/src/mocks/taxonomy.ts) — falls back to a plain
// tag icon for any category added later without a specific match here.
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  politics: Landmark,
  economy: TrendingUp,
  religion: BookMarked,
  technology: Cpu,
  science: FlaskConical,
  sports: Trophy,
  arts: Palette,
  miscellaneous: LayoutGrid,
  health: HeartPulse,
  environment: Leaf,
}

export function PublicHeader() {
  const { t, i18n } = useTranslation(['nav'])
  const { data: session } = useSession()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  // Condenses the masthead once the reader has committed to scrolling, so the
  // brand lockup gets full height at the top of the page and gets out of the
  // way afterwards.
  const [condensed, setCondensed] = useState(false)
  const isAr = i18n.language === 'ar'
  const logo = isAr ? logoNavyAr : logoNavy

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    // Threshold well clear of 0 so a one-pixel scroll can't flip it back and
    // forth; passive listener keeps it off the scroll critical path.
    function onScroll() {
      setCondensed(window.scrollY > 64)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const { data: categories = [] } = useCategories()
  const { data: verdicts = [] } = useVerdicts()

  const categoryItems = categories.map((c) => ({
    to: `/fact-checks?category=${c.slug}`,
    label: isAr ? c.nameAr : c.nameEn,
    icon: CATEGORY_ICONS[c.slug] ?? Tag,
  }))
  const verdictItems = verdicts.map((v) => ({ to: `/fact-checks?verdict=${v.id}`, label: isAr ? v.labelAr : v.labelEn, colorDot: v.color }))

  return (
    <header
      className={`sticky top-0 z-40 animate-in fade-in slide-in-from-top-2 border-b bg-background/90 backdrop-blur-md duration-500 supports-backdrop-filter:bg-background/75 ${
        condensed ? 'border-border elevate-2' : 'border-transparent'
      }`}
    >
      {/* Gold hairline that fills in as the header settles into its condensed
          state — a small signal that the page has been scrolled. */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-px origin-center scale-x-0 bg-linear-to-r from-transparent via-accent to-transparent transition-transform duration-700 ${
          condensed ? 'scale-x-100' : ''
        }`}
      />
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-[height] duration-300 ${
          condensed ? 'h-16' : 'h-20'
        }`}
      >
        <Link to="/" className="group flex flex-col items-start">
          <img
            src={logo}
            alt="VAR"
            className={`w-auto transition-all duration-300 group-hover:scale-105 ${condensed ? 'h-8' : 'h-9 sm:h-10'}`}
          />
          <span
            className={`overflow-hidden text-[10px] font-medium tracking-wide text-muted-foreground uppercase transition-all duration-300 sm:text-xs ${
              condensed ? 'mt-0 max-h-0 opacity-0' : 'mt-0.5 max-h-4 opacity-100'
            }`}
          >
            {t('tagline', { ns: 'common' })}
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          {publicNavItems.map((item) => {
            if (item.type === 'category-dropdown') {
              return (
                <NavDropdown
                  key="cat"
                  label={t(item.labelKey)}
                  items={categoryItems}
                  icon={Tag}
                  tagline={t('factChecksMenu.tagline')}
                  ctaTitle={t('factChecksMenu.ctaTitle')}
                  ctaBody={t('factChecksMenu.ctaBody')}
                  ctaLink={t('factChecksMenu.ctaLink')}
                  ctaTo="/fact-checks"
                />
              )
            }
            if (item.type === 'verdict-dropdown') {
              return (
                <NavDropdown
                  key="verdict"
                  label={t(item.labelKey)}
                  items={verdictItems}
                  icon={ShieldCheck}
                  tagline={t('verdictMenu.tagline')}
                  ctaTitle={t('verdictMenu.ctaTitle')}
                  ctaBody={t('verdictMenu.ctaBody')}
                  ctaLink={t('verdictMenu.ctaLink')}
                  ctaTo="/fact-checks"
                />
              )
            }
            if (item.type === 'about-mega-menu') {
              return <AboutMegaMenu key="about" />
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `group relative py-1 text-sm font-medium transition-colors hover:text-foreground ${
                    isActive ? 'text-foreground' : 'text-muted-foreground'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {t(item.labelKey)}
                    {/* Active state is a persistent gold rule; hover grows the
                        same rule in from the reading edge, so the two states
                        read as one system rather than two separate effects. */}
                    <span
                      aria-hidden
                      className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-accent ${
                        isActive ? '' : 'underline-grow'
                      }`}
                    />
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setSearchOpen(true)} aria-label={t('nav.search')}>
            <Search className="size-4" />
          </Button>
          <div className="hidden items-center gap-1 md:flex">
            <ThemeToggle />
            <LanguageToggle />
          </div>
          <Button asChild size="sm" className="hidden md:inline-flex">
            <Link to={session?.user ? '/my-account' : '/login'}>{session?.user ? t('nav.myAccount') : t('nav.login')}</Link>
          </Button>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side={isAr ? 'right' : 'left'} className="overflow-y-auto">
              <nav className="mt-8 flex flex-col gap-1 px-4">
                <NavLink to="/" end onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-2.5 text-base font-medium text-foreground">
                  {t('nav.home')}
                </NavLink>

                <Accordion type="multiple" className="w-full">
                  <AccordionItem value="categories">
                    <AccordionTrigger className="px-2 text-base font-medium">{t('nav.factChecks')}</AccordionTrigger>
                    <AccordionContent className="flex flex-col gap-1">
                      {categoryItems.map((c) => (
                        <Link key={c.to} to={c.to} onClick={() => setMobileOpen(false)} className="rounded-md px-4 py-2 text-sm text-muted-foreground">
                          {c.label}
                        </Link>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="verdicts">
                    <AccordionTrigger className="px-2 text-base font-medium">{t('nav.verdictTypes')}</AccordionTrigger>
                    <AccordionContent className="flex flex-col gap-1">
                      {verdictItems.map((v) => (
                        <Link key={v.to} to={v.to} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-md px-4 py-2 text-sm text-muted-foreground">
                          <span className="size-2 rounded-full" style={{ backgroundColor: v.colorDot }} />
                          {v.label}
                        </Link>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="about">
                    <AccordionTrigger className="px-2 text-base font-medium">{t('nav.about')}</AccordionTrigger>
                    <AccordionContent className="flex flex-col gap-1">
                      {aboutMenuItemKeys.map((key) => (
                        <Link key={key} to={aboutMenuPaths[key]} onClick={() => setMobileOpen(false)} className="rounded-md px-4 py-2 text-sm text-muted-foreground">
                          {t(`aboutMenu.items.${key}.title`)}
                        </Link>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>

                {publicNavItems
                  .filter((i) => i.type === 'link' && i.to !== '/')
                  .map((item) =>
                    item.type === 'link' ? (
                      <NavLink key={item.to} to={item.to} onClick={() => setMobileOpen(false)} className="rounded-md px-2 py-2.5 text-base font-medium text-foreground">
                        {t(item.labelKey)}
                      </NavLink>
                    ) : null,
                  )}

                <div className="flex items-center gap-2 pt-4">
                  <ThemeToggle />
                  <LanguageToggle />
                </div>
                <Button asChild className="mt-2">
                  <Link to={session?.user ? '/my-account' : '/login'} onClick={() => setMobileOpen(false)}>
                    {session?.user ? t('nav.myAccount') : t('nav.login')}
                  </Link>
                </Button>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}
