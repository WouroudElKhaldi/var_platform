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
    <footer className="surface-dots surface-dots-lg relative overflow-hidden bg-brand text-brand-foreground">
      {/* Gold rule across the top edge — closes the page the same way the
          PageHeader rule opens each section. */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-accent to-transparent" />
      <div aria-hidden className="bloom bloom-drift -top-32 size-96 -inset-e-32" style={{ opacity: 0.14 }} />

      <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-20 md:grid-cols-4">
        <div className="space-y-4 md:col-span-1">
          <img src={logo} alt="VAR" className="h-10 w-auto" />
          <p className="text-sm leading-relaxed text-brand-foreground/70">{t('tagline', { ns: 'common' })}</p>
          <div className="flex gap-2 pt-1">
            {SOCIAL_LINKS.map(({ icon: Icon, href, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex size-9 items-center justify-center rounded-full bg-white/10 text-brand-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-accent hover:text-accent-foreground"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        <nav className="flex flex-col gap-2.5">
          <h3 className="mb-1 text-sm font-semibold tracking-wide text-accent uppercase">{t('nav.home')}</h3>
          {publicNavItems
            .filter((item) => item.type === 'link')
            .map((item) => (
              <Link key={item.to} to={item.to} className="group inline-flex w-fit items-center text-sm text-brand-foreground/70 transition-all duration-300 hover:translate-x-1 hover:text-accent rtl:hover:-translate-x-1">
                {t(item.labelKey)}
              </Link>
            ))}
        </nav>

        <nav className="flex flex-col gap-2.5">
          <h3 className="mb-1 text-sm font-semibold tracking-wide text-accent uppercase">{t('about.title', { ns: 'static' })}</h3>
          {footerAboutLinks.map((item) => (
            <Link key={item.to} to={item.to} className="group inline-flex w-fit items-center text-sm text-brand-foreground/70 transition-all duration-300 hover:translate-x-1 hover:text-accent rtl:hover:-translate-x-1">
              {t(item.labelKey)}
            </Link>
          ))}
          <Link to="/terms" className="group inline-flex w-fit items-center text-sm text-brand-foreground/70 transition-all duration-300 hover:translate-x-1 hover:text-accent rtl:hover:-translate-x-1">
            {t('footer.terms')}
          </Link>
        </nav>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold tracking-wide text-accent uppercase">{t('footer.newsletterTitle')}</h3>
          {subscribed ? (
            <p className="text-sm text-brand-foreground/80">✓ {t('footer.newsletterCta')}</p>
          ) : (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                setSubscribed(true)
              }}
            >
              <Input type="email" required placeholder="email@example.com" className="border-white/20 bg-white/10 text-brand-foreground placeholder:text-brand-foreground/50" />
              <Button type="submit" className="shrink-0 bg-accent text-accent-foreground hover:bg-accent/90">
                <Send className="size-4" />
              </Button>
            </form>
          )}
        </div>
      </div>
      <div className="relative z-10 border-t border-white/10 py-6 text-center text-xs text-brand-foreground/60">
        {t('footer.rights', { year: new Date().getFullYear() })}
      </div>
    </footer>
  )
}
