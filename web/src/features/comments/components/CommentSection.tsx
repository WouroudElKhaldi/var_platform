import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useSession } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface LocalComment {
  id: string
  authorName: string
  body: string
}

// Submission-only per docs/phases/phase-3-public-site.md ("comments default to
// pending, no way to approve them yet") — local component state stands in for
// the real comments API + moderation queue (Phase 5).
export function CommentSection({ factCheckId }: { factCheckId: string }) {
  const { t } = useTranslation('factChecks')
  const { data: session } = useSession()
  const [body, setBody] = useState('')
  const [submitted, setSubmitted] = useState<LocalComment[]>([])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!body.trim() || !session?.user) return
    setSubmitted((prev) => [...prev, { id: `${factCheckId}-${prev.length}`, authorName: session.user.name, body }])
    setBody('')
  }

  return (
    <section className="border-t border-border pt-8">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {t('detail.comments')}
      </h2>

      {session?.user ? (
        <form onSubmit={handleSubmit} className="mb-6 space-y-2">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t('detail.commentPlaceholder')}
            rows={3}
          />
          <Button type="submit" size="sm" disabled={!body.trim()}>
            {t('detail.commentSubmit')}
          </Button>
          <p className="text-xs text-muted-foreground">{t('detail.commentPendingNote')}</p>
        </form>
      ) : (
        <p className="mb-6 text-sm text-muted-foreground">
          <Link to="/login" className="text-accent-text hover:underline">
            {t('detail.commentLoginPrompt')}
          </Link>
        </p>
      )}

      {submitted.length > 0 && (
        <ul className="space-y-4">
          {submitted.map((c) => (
            <li key={c.id} className="rounded-lg bg-muted/40 p-3">
              <p className="text-sm font-medium text-foreground">{c.authorName}</p>
              <p className="text-sm text-muted-foreground">{c.body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
