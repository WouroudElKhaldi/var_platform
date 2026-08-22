import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { FileText, Newspaper, BookOpen, Search } from 'lucide-react'
import { useSearch } from '@/features/search/hooks/useSearch'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'

interface SearchCommandProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Live-suggestion modal, not a page navigation — typing shows matches inline;
// Enter (or "see all results") goes to the full /search results page.
export function SearchCommand({ open, onOpenChange }: SearchCommandProps) {
  const { t, i18n } = useTranslation('search')
  const navigate = useNavigate()
  const isAr = i18n.language === 'ar'
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  // Searching happens server-side now, across both languages at once — the old
  // client-side filter only matched the *current* language's title, so an
  // Arabic reader searching an English term found nothing.
  const { data: results } = useSearch(query, { enabled: open })

  const factCheckResults = (results?.factChecks ?? []).slice(0, 5)
  const articleResults = (results?.articles ?? []).slice(0, 3)
  const resourceResults = (results?.resources ?? []).slice(0, 3)
  const hasResults = factCheckResults.length + articleResults.length + resourceResults.length > 0

  function goToFullResults() {
    onOpenChange(false)
    navigate(`/search?q=${encodeURIComponent(query)}`)
  }

  function goTo(path: string) {
    onOpenChange(false)
    navigate(path)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title={t('title')} description={t('placeholder')}>
      <CommandInput
        placeholder={t('placeholder')}
        value={query}
        onValueChange={setQuery}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && query.trim()) goToFullResults()
        }}
      />
      <CommandList>
        {query.trim().length >= 2 && !hasResults && <CommandEmpty>{t('empty')}</CommandEmpty>}

        {factCheckResults.length > 0 && (
          <CommandGroup heading={t('type.factCheck')}>
            {factCheckResults.map((fc) => (
              <CommandItem key={fc.id} value={fc.id} onSelect={() => goTo(`/fact-checks/${fc.slug}`)}>
                <Newspaper className="me-2 size-4 text-muted-foreground" />
                {isAr ? fc.titleAr : fc.titleEn}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {articleResults.length > 0 && (
          <CommandGroup heading={t('type.article')}>
            {articleResults.map((a) => (
              <CommandItem key={a.id} value={a.id} onSelect={() => goTo(`/articles/${a.slug}`)}>
                <FileText className="me-2 size-4 text-muted-foreground" />
                {isAr ? a.titleAr : a.titleEn}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {resourceResults.length > 0 && (
          <CommandGroup heading={t('type.resource')}>
            {resourceResults.map((r) => (
              <CommandItem key={r.id} value={r.id} onSelect={() => goTo(`/resources/${r.id}`)}>
                <BookOpen className="me-2 size-4 text-muted-foreground" />
                {isAr ? r.titleAr : r.titleEn}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {query.trim() && (
          <CommandGroup>
            <CommandItem value="__see-all" onSelect={goToFullResults} className="text-accent-text">
              <Search className="me-2 size-4" />
              {t('resultsFor', { query })}
            </CommandItem>
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
