import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Send, Bot, Sparkles } from 'lucide-react'
import { PageHeader } from '@/components/composite/PageHeader'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser'
import { getInitials } from '@/lib/utils'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
}

// Staff-only, dashboard-only — no public equivalent exists or should exist,
// see product.md "AI Assistant." UI-only here; the real AiModule (Gemini
// primary, Groq fallback) is Phase 7.
export function AiChatbotPage() {
  const { t } = useTranslation('admin')
  const { user } = useCurrentUser()
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '0', role: 'assistant', text: 'أهلاً! كيف يمكنني مساعدتك في التحقيق اليوم؟' },
  ])
  const [input, setInput] = useState('')

  function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim()) return
    const userMsg: ChatMessage = { id: `${Date.now()}`, role: 'user', text: input }
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: `${Date.now()}-r`, role: 'assistant', text: '(معاينة تصميم — سيتصل هذا المساعد بواجهة Gemini/Groq الحقيقية في مرحلة لاحقة من المشروع)' },
    ])
    setInput('')
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] max-w-2xl flex-col">
      <PageHeader
        eyebrow={t('chatbot.eyebrow')}
        title={t('chatbot.title')}
        description={t('chatbot.disclaimer')}
      />
      <div
        role="log"
        aria-live="polite"
        aria-label={t('chatbot.title')}
        className="flex-1 space-y-4 overflow-y-auto rounded-lg border border-border bg-card p-4"
      >
        {messages.map((m) => (
          <div key={m.id} className={`flex items-start gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            {m.role === 'assistant' ? (
              <div
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
              >
                <Bot className="size-4" />
              </div>
            ) : (
              <Avatar size="sm" className="mt-0.5 shrink-0">
                {user?.image && <AvatarImage src={user.image} alt="" />}
                <AvatarFallback>{getInitials(user?.name)}</AvatarFallback>
              </Avatar>
            )}
            <div
              className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                m.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-muted text-foreground'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-card p-2">
        <Sparkles aria-hidden className="ms-1 size-4 shrink-0 text-accent-text" />
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('chatbot.placeholder')}
          aria-label={t('chatbot.placeholder')}
          className="border-none shadow-none"
        />
        <Button type="submit" size="icon" aria-label={t('chatbot.send')}>
          <Send className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </div>
  )
}
