import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { Search as SearchIcon } from 'lucide-react'
import { useSearch } from '../hooks/useSearch'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { ListRowsSkeleton } from '@/components/composite/skeletons'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export function SearchResultsPage() {
  const { t, i18n } = useTranslation('search')
  const isAr = i18n.language === 'ar'
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const [value, setValue] = useState(q)

  // Server-side now, and searching both languages plus summaries and bodies —
  // the old client-side version only matched titles, and only in whichever
  // language happened to be active.
  const { data, isLoading: isPending } = useSearch(q)

  const results = [
    ...(data?.factChecks ?? []).map((fc) => ({
      type: 'factCheck' as const,
      to: `/fact-checks/${fc.slug}`,
      title: isAr ? fc.titleAr : fc.titleEn,
    })),
    ...(data?.articles ?? []).map((a) => ({
      type: 'article' as const,
      to: `/articles/${a.slug}`,
      title: isAr ? a.titleAr : a.titleEn,
    })),
    ...(data?.resources ?? []).map((r) => ({
      type: 'resource' as const,
      to: `/resources/${r.id}`,
      title: isAr ? r.titleAr : r.titleEn,
    })),
    ...(data?.workshops ?? []).map((w) => ({
      type: 'workshop' as const,
      to: `/workshops/${w.slug}`,
      title: isAr ? w.titleAr : w.titleEn,
    })),
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <PageHeader title={t('title')} />
      <form
        className="mb-8 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setSearchParams(value ? { q: value } : {})
        }}
      >
        <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={t('placeholder')} />
        <Button type="submit">
          <SearchIcon className="size-4" />
        </Button>
      </form>

      {q && <p className="mb-4 text-sm text-muted-foreground">{t('resultsFor', { query: q })}</p>}

      {q && isPending ? (
        <ListRowsSkeleton count={4} />
      ) : q && results.length === 0 ? (
        <EmptyState title={t('empty')} />
      ) : (
        <ul className="space-y-2">
          {results.map((r, i) => (
            <li key={i}>
              <Link to={r.to} className="flex items-center gap-3 rounded-lg border border-border p-3 hover:border-primary">
                <Badge variant="outline">{t(`type.${r.type}`)}</Badge>
                <span className="text-foreground">{r.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
