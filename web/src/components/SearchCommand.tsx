import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { FileText, Newspaper, BookOpen, Search } from 'lucide-react'
import { mockFactChecks, mockArticles, mockResources } from '@/mocks'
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

  const q = query.trim().toLowerCase()
  const factCheckResults = q
    ? mockFactChecks
        .filter((fc) => fc.status === 'PUBLISHED' && ((isAr ? fc.titleAr : fc.titleEn).toLowerCase().includes(q)))
        .slice(0, 5)
    : []
  const articleResults = q ? mockArticles.filter((a) => (isAr ? a.titleAr : a.titleEn).toLowerCase().includes(q)).slice(0, 3) : []
  const resourceResults = q ? mockResources.filter((r) => (isAr ? r.titleAr : r.titleEn).toLowerCase().includes(q)).slice(0, 3) : []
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
        {q && !hasResults && <CommandEmpty>{t('empty')}</CommandEmpty>}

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
