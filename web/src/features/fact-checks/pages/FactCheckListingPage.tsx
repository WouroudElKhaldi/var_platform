import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search } from 'lucide-react'
import { useFactChecks } from '../hooks/useFactChecks'
import { useCategories, useVerdicts } from '@/features/taxonomy/hooks/useTaxonomy'
import { FactCheckCard } from '../components/FactCheckCard'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useMotionPreset } from '@/lib/motion-utils'
import { readableTextOn } from '@/lib/contrast'

export function FactCheckListingPage() {
  const { t, i18n } = useTranslation(['factChecks', 'common'])
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') ?? '')

  const categorySlug = searchParams.get('category') ?? undefined
  const verdictId = searchParams.get('verdict') ?? undefined

  const { data: factChecks, isPending } = useFactChecks({ categorySlug, verdictId, query: searchParams.get('q') ?? undefined })
  const { reduced } = useMotionPreset()
  const { data: categories = [] } = useCategories()
  const { data: verdicts = [] } = useVerdicts()
  const filterKey = `${categorySlug ?? ''}|${verdictId ?? ''}|${searchParams.get('q') ?? ''}`

  function updateParam(key: string, value: string | undefined) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PageHeader title={t('listing.title')} description={t('listing.description')} />

      <form
        className="mb-6 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          updateParam('q', query || undefined)
        }}
      >
        <InputGroup className="h-10 max-w-md border-2 bg-card">
          <InputGroupAddon>
            <Search aria-hidden className="size-4" />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('listing.searchPlaceholder')}
            aria-label={t('listing.searchPlaceholder')}
          />
        </InputGroup>
        <Button type="submit" variant="secondary" aria-label={t('listing.searchSubmit')}>
          <Search aria-hidden className="size-4" />
        </Button>
      </form>

      <div className="mb-8 flex flex-wrap gap-x-2 gap-y-3">
        <Button
          size="sm"
          variant={!categorySlug ? 'default' : 'outline'}
          onClick={() => updateParam('category', undefined)}
          aria-pressed={!categorySlug}
          className="relative"
        >
          {t('listing.allCategories')}
          {!categorySlug && <span className="absolute inset-x-3 -bottom-1.5 h-0.5 rounded-full bg-accent" aria-hidden />}
        </Button>
        {categories.map((c) => {
          const active = categorySlug === c.slug
          return (
            <Button
              key={c.id}
              size="sm"
              variant={active ? 'default' : 'outline'}
              onClick={() => updateParam('category', c.slug)}
              aria-pressed={active}
              className="relative"
            >
              {i18n.language === 'ar' ? c.nameAr : c.nameEn}
              {active && <span className="absolute inset-x-3 -bottom-1.5 h-0.5 rounded-full bg-accent" aria-hidden />}
            </Button>
          )
        })}
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={!verdictId ? 'secondary' : 'ghost'}
          onClick={() => updateParam('verdict', undefined)}
          aria-pressed={!verdictId}
        >
          {t('listing.allVerdicts')}
        </Button>
        {verdicts.map((v) => {
          const active = verdictId === v.id
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => updateParam('verdict', v.id)}
              aria-pressed={active}
              className={`inline-flex min-h-8 items-center rounded-full px-3.5 py-1.5 text-xs font-semibold outline-none transition-all duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                active ? 'elevate-2' : ''
              }`}
              style={{
                backgroundColor: v.color,
                // Same contrast problem as VerdictBadge: hardcoded white failed
                // 4.5:1 on 7 of the 13 verdict colors. Computed per color.
                color: readableTextOn(v.color),
                opacity: verdictId && !active ? 0.4 : 1,
              }}
            >
              {i18n.language === 'ar' ? v.labelAr : v.labelEn}
            </button>
          )
        })}
      </div>

      {isPending ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {factChecks && factChecks.length > 0 ? (
            <motion.div
              key={filterKey}
              initial={reduced ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: reduced ? 0.01 : 0.2 }}
              className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {/* Editorial rhythm: the first result gets the lead treatment
                  (double width, taller, larger type) so the page has a clear
                  top story instead of reading as an undifferentiated wall of
                  equal-weight cards. Only when there are enough results for the
                  span not to leave a hole in the grid. */}
              {factChecks.map((fc, i) => {
                const isLead = i === 0 && factChecks.length >= 3
                return (
                  <div key={fc.id} className={isLead ? 'sm:col-span-2 lg:row-span-2' : undefined}>
                    <FactCheckCard factCheck={fc} variant={isLead ? 'lead' : 'default'} />
                  </div>
                )
              })}
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={reduced ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: reduced ? 0.01 : 0.2 }}
            >
              <EmptyState title={t('listing.empty')} variant="public" />
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
