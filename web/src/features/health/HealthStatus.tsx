import { useTranslation } from 'react-i18next'
import { useHealthCheck } from './useHealthCheck'

export function HealthStatus() {
  const { t } = useTranslation()
  const { isPending, isError } = useHealthCheck()

  const label = isPending
    ? t('health.checking')
    : isError
      ? t('health.error')
      : t('health.ok')

  const dotClass = isPending
    ? 'bg-muted-foreground'
    : isError
      ? 'bg-destructive'
      : 'bg-accent'

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className={`inline-block h-2 w-2 rounded-full ${dotClass}`} />
      {label}
    </div>
  )
}
