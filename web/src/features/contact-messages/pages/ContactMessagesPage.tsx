import { useTranslation } from 'react-i18next'
import { Mail, Trash2 } from 'lucide-react'
import { useContactMessages } from '@/features/community/hooks/useCommunity'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import { PageHeader } from '@/components/composite/PageHeader'
import { StatCard } from '@/components/composite/StatCard'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { StatCardRowSkeleton } from '@/components/composite/skeletons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { contactMessageStatusColor } from '@/lib/badge-colors'
import type { ContactMessage } from '@/types'

const { useUpdate, useDelete } = createDevDataMutations<ContactMessage>('contact-messages', 'contact-messages')

export function ContactMessagesPage() {
  const { data: page, isPending } = useContactMessages()
  const messages = page?.items ?? []

  const { t, i18n } = useTranslation('admin')
  const unreadCount = messages.filter((m) => m.status === 'NEW').length


  const updateMessage = useUpdate()
  const deleteMessage = useDelete()

  const columns: DataTableColumn<ContactMessage>[] = [
    {
      header: t('contactMessages.columns.name'),
      accessor: (m) => (
        <div>
          <p className="font-medium text-foreground">{m.name}</p>
          <p className="text-xs text-muted-foreground">{m.email}</p>
        </div>
      ),
    },
    {
      header: t('contactMessages.columns.subject'),
      accessor: (m) => (
        <span className="flex items-center gap-2">
          <span className="line-clamp-1 max-w-xs">{m.subject ?? '—'}</span>
          {m.isJoinTeamRequest && <Badge variant="secondary">{t('contactMessages.joinTeamBadge')}</Badge>}
        </span>
      ),
    },
    {
      header: t('contactMessages.columns.status'),
      accessor: (m) => <Badge className={contactMessageStatusColor[m.status]}>{t(`contactMessages.status.${m.status}`)}</Badge>,
    },
    {
      header: t('contactMessages.columns.date'),
      accessor: (m) => new Date(m.createdAt).toLocaleDateString(i18n.language === 'ar' ? 'ar' : 'en', { month: 'short', day: 'numeric' }),
    },
    {
      header: t('common.actions'),
      accessor: (m) => (
        <div className="flex items-center gap-2">
          {m.status === 'NEW' && (
            <Button size="sm" variant="outline" onClick={() => updateMessage.mutateAsync({ id: m.id, data: { status: 'READ' } })}>
              {t('contactMessages.markRead')}
            </Button>
          )}
          {m.status !== 'RESPONDED' && (
            <Button size="sm" variant="outline" onClick={() => updateMessage.mutateAsync({ id: m.id, data: { status: 'RESPONDED' } })}>
              {t('contactMessages.markResponded')}
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label={t('contactMessages.remove', { name: m.name })}>
                <Trash2 aria-hidden className="size-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t('contactMessages.removeConfirmTitle')}</AlertDialogTitle>
                <AlertDialogDescription>{t('contactMessages.removeConfirmDescription', { name: m.name })}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('team.cancel')}</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteMessage.mutateAsync(m.id)}>{t('common.delete')}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title={t('contactMessages.title')} description={t('contactMessages.description')} />

      {isPending ? (
        <StatCardRowSkeleton count={1} className="sm:grid-cols-2 lg:grid-cols-4" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t('contactMessages.unread')}
            value={unreadCount}
            icon={Mail}
            tone={unreadCount > 0 ? 'attention' : 'neutral'}
          />
        </div>
      )}

      <DataTable
        caption={t('contactMessages.title')}
        columns={columns}
        data={messages}
        keyExtractor={(m) => m.id}
        emptyState={<EmptyState icon={Mail} title={t('contactMessages.empty')} />}
        loading={isPending}
      />
    </div>
  )
}
