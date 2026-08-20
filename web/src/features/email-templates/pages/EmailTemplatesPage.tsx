import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Mail, Pencil, Plus, Trash2 } from 'lucide-react'
import { mockEmailTemplates } from '@/mocks'
import { createDevDataMutations } from '@/lib/useDevDataMutations'
import type { EmailTemplate } from '@/types'
import { PageHeader } from '@/components/composite/PageHeader'
import { DataTable, type DataTableColumn } from '@/components/composite/DataTable'
import { EmptyState } from '@/components/composite/EmptyState'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { RichTextEditor } from '@/components/composite/RichTextEditor'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
} from '@/components/ui/alert-dialog'
import { formatRelativeTime } from '@/lib/utils'

const { useCreate, useUpdate, useDelete } = createDevDataMutations<EmailTemplate>('email-templates', 'email-templates')

const EMPTY_DRAFT = { key: '', subjectAr: '', subjectEn: '', bodyAr: '', bodyEn: '' }

export function EmailTemplatesPage() {
  const { t, i18n } = useTranslation('admin')
  const isAr = i18n.language === 'ar'

  // Read via useQuery (not the static import directly) keyed to match
  // createDevDataMutations' queryKeyPrefix — same fix the taxonomy managers
  // needed, otherwise create/update/delete below would have nothing to
  // invalidate and this list would never visibly refresh.
  const { data: templates = mockEmailTemplates } = useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => mockEmailTemplates,
  })

  const [editing, setEditing] = useState<EmailTemplate | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [deleteTarget, setDeleteTarget] = useState<EmailTemplate | null>(null)

  const createTemplate = useCreate()
  const updateTemplate = useUpdate()
  const deleteTemplate = useDelete()

  useEffect(() => {
    setDraft(
      editing
        ? { key: editing.key, subjectAr: editing.subjectAr, subjectEn: editing.subjectEn, bodyAr: editing.bodyAr, bodyEn: editing.bodyEn }
        : EMPTY_DRAFT,
    )
  }, [editing])

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(tpl: EmailTemplate) {
    setEditing(tpl)
    setDialogOpen(true)
  }

  function save() {
    if (editing) {
      updateTemplate.mutate(
        { id: editing.id, data: { ...draft, updatedAt: new Date().toISOString() } },
        { onSuccess: () => setDialogOpen(false) },
      )
    } else {
      createTemplate.mutate(
        { ...draft, updatedAt: new Date().toISOString() },
        { onSuccess: () => setDialogOpen(false) },
      )
    }
  }

  const isSaving = createTemplate.isPending || updateTemplate.isPending

  const columns: DataTableColumn<EmailTemplate>[] = [
    {
      header: t('emailTemplates.columns.subject'),
      accessor: (tpl) => (
        <div className="flex items-center gap-3">
          <div aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Mail className="size-4" />
          </div>
          <span className="font-medium text-foreground">{isAr ? tpl.subjectAr : tpl.subjectEn}</span>
        </div>
      ),
    },
    { header: t('emailTemplates.columns.key'), accessor: (tpl) => <Badge variant="outline">{tpl.key}</Badge> },
    {
      header: t('emailTemplates.columns.updatedAt'),
      accessor: (tpl) => (
        <span className="text-sm text-muted-foreground">{formatRelativeTime(tpl.updatedAt, isAr ? 'ar' : 'en')}</span>
      ),
    },
    {
      header: '',
      className: 'text-end',
      accessor: (tpl) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('emailTemplates.editTitle')}
            onClick={(e) => {
              e.stopPropagation()
              openEdit(tpl)
            }}
          >
            <Pencil aria-hidden className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('common.delete')}
            onClick={(e) => {
              e.stopPropagation()
              setDeleteTarget(tpl)
            }}
          >
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        eyebrow={t('emailTemplates.eyebrow')}
        title={t('emailTemplates.title')}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus aria-hidden className="me-2 size-4" />
            {t('emailTemplates.add')}
          </Button>
        }
      />

      <DataTable
        caption={t('emailTemplates.title')}
        columns={columns}
        data={templates}
        keyExtractor={(tpl) => tpl.id}
        onRowClick={openEdit}
        emptyState={<EmptyState icon={Mail} title={t('emailTemplates.empty')} />}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? t('emailTemplates.editTitle') : t('emailTemplates.addTitle')}</DialogTitle>
            <DialogDescription>{t('emailTemplates.formDescription')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="template-key">{t('emailTemplates.keyLabel')}</Label>
              <Input
                id="template-key"
                dir="ltr"
                placeholder={t('emailTemplates.keyPlaceholder')}
                value={draft.key}
                onChange={(e) => setDraft((d) => ({ ...d, key: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">{t('emailTemplates.keyHint')}</p>
            </div>

            <Tabs defaultValue="ar">
              <TabsList>
                <TabsTrigger value="ar">عربي</TabsTrigger>
                <TabsTrigger value="en">English</TabsTrigger>
              </TabsList>
              <TabsContent value="ar" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="template-subject-ar">{t('emailTemplates.editSubject')}</Label>
                  <Input
                    id="template-subject-ar"
                    dir="rtl"
                    value={draft.subjectAr}
                    onChange={(e) => setDraft((d) => ({ ...d, subjectAr: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="template-body-ar">{t('emailTemplates.editBody')}</Label>
                  <RichTextEditor value={draft.bodyAr} onChange={(v) => setDraft((d) => ({ ...d, bodyAr: v }))} dir="rtl" />
                </div>
              </TabsContent>
              <TabsContent value="en" className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="template-subject-en">{t('emailTemplates.editSubject')}</Label>
                  <Input
                    id="template-subject-en"
                    dir="ltr"
                    value={draft.subjectEn}
                    onChange={(e) => setDraft((d) => ({ ...d, subjectEn: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="template-body-en">{t('emailTemplates.editBody')}</Label>
                  <RichTextEditor value={draft.bodyEn} onChange={(v) => setDraft((d) => ({ ...d, bodyEn: v }))} dir="ltr" />
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={save} disabled={isSaving}>
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('emailTemplates.deleteConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('emailTemplates.deleteConfirmDescription', {
                subject: deleteTarget ? (isAr ? deleteTarget.subjectAr : deleteTarget.subjectEn) : '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteTarget) deleteTemplate.mutate(deleteTarget.id)
                setDeleteTarget(null)
              }}
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
