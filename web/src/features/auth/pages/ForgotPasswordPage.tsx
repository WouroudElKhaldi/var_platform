import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { KeyRound, MailCheck } from 'lucide-react'
import { requestPasswordReset } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthLayout } from '../components/AuthLayout'

const schema = z.object({ email: z.string().email() })
type FormValues = z.infer<typeof schema>

export function ForgotPasswordPage() {
  const { t } = useTranslation('auth')
  const [sent, setSent] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    // Always show success (no user enumeration), even though the api-side
    // sendResetPassword is currently a console.log stub — see
    // api/src/auth/auth.config.ts.
    await requestPasswordReset({ email: values.email, redirectTo: '/reset-password' })
    setSent(true)
  }

  return (
    <AuthLayout>
      <div className="space-y-6 rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="space-y-1 text-center">
          <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-primary/70 text-primary-foreground">
            <KeyRound className="size-6" />
          </div>
          <h1 className="font-heading text-2xl text-foreground">{t('forgotPassword.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('forgotPassword.subtitle')}</p>
        </div>

        {sent ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-s-4 border-s-accent bg-muted/40 p-6 text-center">
            <MailCheck className="size-6 text-accent-text" />
            <p className="text-sm text-muted-foreground">{t('forgotPassword.success')}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">{t('forgotPassword.email')}</Label>
              <Input id="email" type="email" autoComplete="email" {...register('email')} />
            </div>
            <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
              {isSubmitting ? t('forgotPassword.submitting') : t('forgotPassword.submit')}
            </Button>
          </form>
        )}

        <p className="text-center text-sm">
          <Link to="/login" className="text-accent-text hover:underline">
            {t('forgotPassword.backToLogin')}
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
