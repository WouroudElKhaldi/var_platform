import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Camera, MessageCircle, Rss, Send } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { footerAboutLinks, publicNavItems } from './nav-config'
import logoWhiteAr from '@/assets/brand/logo-ar-white.png'
import logoWhiteEn from '@/assets/brand/logo-en-white.png'

// lucide-react dropped trademarked brand glyphs — generic icons stand in
// until real social icons/links are supplied.
const SOCIAL_LINKS = [
  { icon: MessageCircle, href: 'https://facebook.com', label: 'Facebook' },
  { icon: Camera, href: 'https://instagram.com', label: 'Instagram' },
  { icon: Rss, href: 'https://twitter.com', label: 'X / Twitter' },
]

export function PublicFooter() {
  const { t, i18n } = useTranslation(['nav', 'common'])
  const isAr = i18n.language === 'ar'
  const [subscribed, setSubscribed] = useState(false)
  const logo = isAr ? logoWhiteAr : logoWhiteEn

  return (
    <footer className="relative overflow-hidden bg-sidebar text-sidebar-foreground">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-4">
        <div className="space-y-4 md:col-span-1">
          <img src={logo} alt="VAR" className="h-10 w-auto" />
          <p className="text-sm text-sidebar-foreground/70">{t('tagline', { ns: 'common' })}</p>
          <div className="flex gap-2 pt-1">
            {SOCIAL_LINKS.map(({ icon: Icon, href, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex size-9 items-center justify-center rounded-full bg-white/10 text-sidebar-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        <nav className="flex flex-col gap-2.5">
          <h3 className="mb-1 text-sm font-semibold text-accent">{t('nav.home')}</h3>
          {publicNavItems
            .filter((item) => item.type === 'link')
            .map((item) => (
              <Link key={item.to} to={item.to} className="text-sm text-sidebar-foreground/70 transition-colors hover:text-sidebar-foreground">
                {t(item.labelKey)}
              </Link>
            ))}
        </nav>

        <nav className="flex flex-col gap-2.5">
          <h3 className="mb-1 text-sm font-semibold text-accent">{t('about.title', { ns: 'static' })}</h3>
          {footerAboutLinks.map((item) => (
            <Link key={item.to} to={item.to} className="text-sm text-sidebar-foreground/70 transition-colors hover:text-sidebar-foreground">
              {t(item.labelKey)}
            </Link>
          ))}
          <Link to="/terms" className="text-sm text-sidebar-foreground/70 transition-colors hover:text-sidebar-foreground">
            {t('footer.terms')}
          </Link>
        </nav>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-accent">{t('footer.newsletterTitle')}</h3>
          {subscribed ? (
            <p className="text-sm text-sidebar-foreground/80">✓ {t('footer.newsletterCta')}</p>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                setSubscribed(true)
              }}
            >
              <Input type="email" required placeholder="email@example.com" className="border-white/20 bg-white/10 text-sidebar-foreground placeholder:text-sidebar-foreground/50" />
              <Button type="submit" className="shrink-0 bg-accent text-accent-foreground hover:bg-accent/90">
                <Send className="size-4" />
              </Button>
            </form>
          )}
        </div>
      </div>
      <div className="relative border-t border-white/10 py-5 text-center text-xs text-sidebar-foreground/60">
        {t('footer.rights', { year: new Date().getFullYear() })}
      </div>
    </footer>
  )
}
