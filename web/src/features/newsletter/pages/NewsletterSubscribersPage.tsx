import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Users, UserCheck, UserX, Plus, Trash2 } from 'lucide-react'
import { useNewsletterSubscribers } from '@/features/community/hooks/useCommunity'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import { PageHeader } from '@/components/composite/PageHeader'
import { StatCard } from '@/components/composite/StatCard'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { StatCardRowSkeleton } from '@/components/composite/skeletons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import type { NewsletterSubscriber, NewsletterSubscriberStatus } from '@/types'

// Same semantics as submissionStatusColor in badge-colors.ts (navy = active,
// muted = inactive) applied to subscriber status here since there's no shared
// map for this specific union yet.
const subscriberStatusColor: Record<NewsletterSubscriberStatus, string> = {
  SUBSCRIBED: 'bg-primary/10 text-primary',
  PENDING: 'bg-accent/20 text-accent-foreground',
  UNSUBSCRIBED: 'bg-muted text-muted-foreground',
}

const { useCreate, useUpdate, useDelete } = createDevDataMutations<NewsletterSubscriber>(
  'newsletter-subscribers',
  'newsletter-subscribers',
)

export function NewsletterSubscribersPage() {
  const { data: page, isPending } = useNewsletterSubscribers()
  const subscribers = page?.items ?? []

  const { t } = useTranslation('admin')
  const [addOpen, setAddOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [source, setSource] = useState('')


  const createSubscriber = useCreate()
  const updateSubscriber = useUpdate()
  const deleteSubscriber = useDelete()

  const total = subscribers.length
  const active = subscribers.filter((s) => s.status === 'SUBSCRIBED').length
  const unsubscribed = subscribers.filter((s) => s.status === 'UNSUBSCRIBED').length

  function handleAdd() {
    createSubscriber
      .mutateAsync({ email, status: 'SUBSCRIBED', source: source || null, createdAt: new Date().toISOString() })
      .then(() => {
        setAddOpen(false)
        setEmail('')
        setSource('')
      })
  }

  function toggleStatus(subscriber: NewsletterSubscriber) {
    const nextStatus: NewsletterSubscriberStatus = subscriber.status === 'UNSUBSCRIBED' ? 'SUBSCRIBED' : 'UNSUBSCRIBED'
    updateSubscriber.mutateAsync({ id: subscriber.id, data: { status: nextStatus } })
  }

  const columns: DataTableColumn<NewsletterSubscriber>[] = [
    { header: t('newsletterSubscribers.columns.email'), accessor: (s) => s.email },
    {
      header: t('newsletterSubscribers.columns.status'),
      accessor: (s) => <Badge className={subscriberStatusColor[s.status]}>{s.status}</Badge>,
    },
    { header: t('newsletterSubscribers.columns.source'), accessor: (s) => s.source ?? '—' },
    {
      header: t('common.actions'),
      accessor: (s) => (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => toggleStatus(s)}>
            {s.status === 'UNSUBSCRIBED'
              ? t('newsletterSubscribers.resubscribe')
              : t('newsletterSubscribers.unsubscribe')}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label={t('newsletterSubscribers.remove', { email: s.email })}>
                <Trash2 aria-hidden className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('newsletterSubscribers.removeConfirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t('newsletterSubscribers.removeConfirmDescription', { email: s.email })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('team.cancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteSubscriber.mutateAsync(s.id)}>{t('common.delete')}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        eyebrow={t('newsletterSubscribers.eyebrow')}
        title={t('newsletterSubscribers.title')}
        actions={
          <div className="flex gap-2">
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="me-2 size-4" />
                  {t('newsletterSubscribers.add')}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('newsletterSubscribers.addTitle')}</DialogTitle>
                  <DialogDescription>{t('newsletterSubscribers.addDescription')}</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="subscriber-email">{t('newsletterSubscribers.columns.email')}</Label>
                    <Input id="subscriber-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subscriber-source">{t('newsletterSubscribers.columns.source')}</Label>
                    <Input id="subscriber-source" value={source} onChange={(e) => setSource(e.target.value)} />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleAdd} disabled={!email || createSubscriber.isPending}>
                    {t('newsletterSubscribers.add')}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button variant="outline" size="sm">
              <Download className="me-2 size-4" />
              {t('common.export')}
            </Button>
          </div>
        }
      />
      {isPending ? (
        <StatCardRowSkeleton count={3} className="mb-6 sm:grid-cols-3" />
      ) : (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <StatCard label={t('newsletterSubscribers.stats.total')} value={total} icon={Users} />
          <StatCard label={t('newsletterSubscribers.stats.active')} value={active} icon={UserCheck} />
          <StatCard label={t('newsletterSubscribers.stats.unsubscribed')} value={unsubscribed} icon={UserX} />
        </div>
      )}
      <DataTable
        caption={t('newsletterSubscribers.title')}
        columns={columns}
        data={subscribers}
        keyExtractor={(s) => s.id}
        loading={isPending}
      />
    </div>
  )
}
