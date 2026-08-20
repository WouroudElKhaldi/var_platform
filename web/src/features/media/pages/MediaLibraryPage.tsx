import { useTranslation } from 'react-i18next'
import { Upload, ImageIcon, FileText, Film, UploadCloud } from 'lucide-react'
import { PageHeader } from '@/components/composite/PageHeader'
import { EmptyState } from '@/components/composite/EmptyState'
import { StatCard } from '@/components/composite/StatCard'
import { Button } from '@/components/ui/button'

// No real file storage yet (DigitalOcean Spaces wiring is a later phase) — this
// is a UI-only dropzone that visually anchors the page without pretending to
// accept uploads. Stat row uses static placeholder counts (no mock media data
// exists yet) purely to demonstrate the intended layout once real files exist.
export function MediaLibraryPage() {
  const { t } = useTranslation('admin')

  return (
    <div>
      <PageHeader
        eyebrow={t('media.eyebrow')}
        title={t('media.title')}
        description={t('media.description')}
        actions={
          <Button size="sm">
            <Upload className="me-2 size-4" />
            {t('media.upload')}
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label={t('media.stats.files')} value={0} icon={ImageIcon} />
        <StatCard label={t('media.stats.images')} value={0} icon={FileText} />
        <StatCard label={t('media.stats.videos')} value={0} icon={Film} />
      </div>

      <div className="rounded-lg border-2 border-dashed border-border bg-muted/20 p-2">
        <EmptyState
          icon={UploadCloud}
          title={t('media.empty')}
          description={t('media.dropHint')}
          action={
            <Button variant="outline" size="sm" className="mt-2">
              <Upload className="me-2 size-4" />
              {t('media.browse')}
            </Button>
          }
        />
      </div>
    </div>
  )
}
