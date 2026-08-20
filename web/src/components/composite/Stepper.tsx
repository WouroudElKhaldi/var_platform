import { Check } from 'lucide-react'

interface StepperProps {
  steps: string[]
  currentIndex: number
}

export function Stepper({ steps, currentIndex }: StepperProps) {
  return (
    <ol className="flex items-center gap-2 overflow-x-auto">
      {steps.map((step, index) => {
        const isDone = index < currentIndex
        const isCurrent = index === currentIndex
        return (
          <li key={step} aria-current={isCurrent ? 'step' : undefined} className="flex shrink-0 items-center gap-2">
            <div
              aria-hidden
              className={`flex size-6 items-center justify-center rounded-full text-xs font-medium ${
                isDone
                  ? 'bg-primary text-primary-foreground'
                  : isCurrent
                    ? 'bg-accent text-accent-foreground'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {isDone ? <Check className="size-3.5" /> : index + 1}
            </div>
            <span className={`text-sm ${isCurrent ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
              {step}
            </span>
            {index < steps.length - 1 && <div className="mx-1 h-px w-6 bg-border" />}
          </li>
        )
      })}
    </ol>
  )
}
