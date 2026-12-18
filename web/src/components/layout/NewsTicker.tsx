import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { io, type Socket } from 'socket.io-client'
import { Radio } from 'lucide-react'

interface NewsTickerItemDto {
  id: string
  title: string
  link: string
  sourceName: string
  language: string
  publishedAt: string
}

// Real headlines from Google News RSS (see api/src/news-ticker) — not VAR's
// own reporting, see the disclaimer on NewsDetailPage. Pure CSS animation
// (no motion/react), so the site-wide prefers-reduced-motion rule in
// index.css already covers it automatically.
export function NewsTicker() {
  const { t, i18n } = useTranslation(['news', 'common'])
  const isAr = i18n.language === 'ar'
  const language = isAr ? 'ar' : 'en'
  const [items, setItems] = useState<NewsTickerItemDto[]>([])
  // 'unavailable' = the news service isn't reachable (the usual case until the
  // NestJS API ships). Tracked explicitly so the bar can say so instead of
  // sitting on "loading…" forever, and so the socket below never opens against
  // a backend that already proved to be down.
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading')

  useEffect(() => {
    let cancelled = false
    // Clear immediately on language switch — otherwise the previous
    // language's headlines stay on screen (now animating in the wrong
    // direction) until the new-language fetch resolves, which briefly
    // showed the old language after switching.
    setItems([])
    setStatus('loading')
    fetch(`/api/v1/news-ticker?language=${language}`)
      .then((res) => {
        // A 502/404 still resolves the promise — without this check the
        // error-page body reached .json() and threw somewhere less obvious.
        if (!res.ok) throw new Error(`news-ticker ${res.status}`)
        return res.json()
      })
      .then((data: NewsTickerItemDto[]) => {
        if (cancelled) return
        setItems(data)
        setStatus(data.length > 0 ? 'ready' : 'unavailable')
      })
      .catch(() => {
        if (!cancelled) setStatus('unavailable')
      })
    return () => {
      cancelled = true
    }
  }, [language])

  useEffect(() => {
    // Only open the live socket once the REST call proved the service is up.
    // Previously this connected unconditionally, so with the API down
    // socket.io retried forever — an endless 502 loop that spammed the console
    // and kept the connection churning on every public page.
    if (status !== 'ready') return

    const socket: Socket = io('/news-ticker', {
      // Bounded retries: a live ticker is a nice-to-have, and a backend that
      // dropped mid-session shouldn't turn into an infinite reconnect storm.
      reconnectionAttempts: 3,
      reconnectionDelay: 2000,
    })
    socket.on('news:new', (newItems: NewsTickerItemDto[]) => {
      const matching = newItems.filter((item) => item.language === language)
      if (matching.length === 0) return
      setItems((current) => {
        // a headline can come both from the first load and from the live feed
        const fresh = new Set(matching.map((item) => item.id))
        return [...matching, ...current.filter((item) => !fresh.has(item.id))].slice(0, 30)
      })
    })
    return () => {
      socket.disconnect()
    }
  }, [language, status])

  // Duplicated once so the marquee loop is seamless (the track scrolls
  // exactly one copy's width, then the transform resets invisibly).
  const track = items.length > 0 ? [...items, ...items] : []

  // The bar itself always renders, even before the first fetch resolves —
  // returning null while loading reserved no space, so the sticky header
  // below would suddenly jump down the moment data arrived (worse on
  // Arabic, since it's the default language and this is the very first
  // fetch on cold page load). A pulse placeholder fills the same slot
  // instead, so there's no layout shift either way.
  // dir="ltr" on the whole bar, not just the track (see the comment further
  // down for the full story): under dir="rtl" the outer flex row itself
  // mirrors too, putting the scroll viewport on the *opposite* physical
  // side from where the inner track's own left-to-right content actually
  // exits — which reads as content vanishing right at the "Live" label
  // instead of scrolling cleanly past it. Pinning the whole bar to one
  // fixed physical layout in both languages removes the ambiguity
  // entirely — a live-ticker bar reads fine as a consistent strip either
  // way, the content is what carries the language, not this chrome.
  return (
    <div dir="ltr" className="flex h-8 items-center overflow-hidden border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
      <span className="z-10 flex h-full shrink-0 items-center gap-1.5 bg-sidebar px-3 text-xs font-semibold text-accent">
        <Radio className="size-3.5 animate-pulse" aria-hidden />
        {t('ticker.live')}
      </span>
      {track.length > 0 ? (
        <div className="overflow-hidden">
          {/* dir="ltr" is deliberate and load-bearing, not a mistake: under
              the page's own dir="rtl", the browser mirrors this flex row
              (children laid out right-to-left) *and* w-max sizes the box to
              its content, so at translateX(0) the un-animated box could sit
              entirely outside the visible window. Forcing ltr here pins the
              box's own layout regardless of page language; dir="auto" per
              item below still lets each headline's own text shape/align
              correctly, only the *row's* layout direction is fixed.

              No rtl: animation-direction reversal here (deliberately removed
              — it was the actual bug, not a refinement on top of one):
              Tailwind's rtl: variant matches on the nearest [dir] ancestor
              in the DOM tree, which is still <html dir="rtl">, completely
              ignoring this element's own dir="ltr". So the reversed
              animation kept firing anyway, now combined with a force-LTR
              box it was never designed against, which parked the whole
              track outside the clip region for the entire cycle — visible
              DOM, zero rendered text. The ticker now always scrolls the same
              physical direction in both languages, i.e. exactly the English
              behavior that was already working, just also applied to
              Arabic. */}
          <div
            dir="ltr"
            className="flex w-max shrink-0 animate-[marquee_140s_linear_infinite] items-center gap-8 py-1.5 ps-8 hover:[animation-play-state:paused]"
          >
            {track.map((item, i) => (
              <Link
                key={`${item.id}-${i < items.length ? 'a' : 'b'}`}
                to={`/news/${item.id}`}
                dir="auto"
                className="flex shrink-0 items-center gap-2 text-xs text-sidebar-foreground/80 transition-colors hover:text-accent"
              >
                <span className="font-semibold text-accent">{item.sourceName}</span>
                <span className="max-w-xs truncate sm:max-w-md">{item.title}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        // Two distinct empty states. 'loading' is genuinely transient. When the
        // service is unreachable the bar shows the brand tagline instead of a
        // "loading…" that would never resolve — deliberately not placeholder
        // headlines, since inventing plausible ones attributed to real outlets
        // is exactly the thing this organisation exists to fight.
        <div dir="auto" className="ps-8 text-xs text-sidebar-foreground/45">
          {status === 'loading' ? t('ticker.loading') : t('tagline', { ns: 'common' })}
        </div>
      )}
    </div>
  )
}
