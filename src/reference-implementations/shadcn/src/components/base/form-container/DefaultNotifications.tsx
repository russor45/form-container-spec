import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useFormContainerContext, useInternals } from './context.js'
import { resultMessages } from './fieldMessages.js'

export function DefaultNotifications() {
  const { submitResult } = useFormContainerContext()
  const { labels, openingId, wiring } = useInternals()
  const [messages, setMessages] = useState<string[]>([])

  // Field labels are read from the DOM, so compute after rendering. This also inserts the text
  // into a live region that already exists.
  useEffect(() => {
    setMessages(resultMessages(submitResult, wiring.getForm()))
  }, [submitResult, openingId, wiring])

  // `retry` is only ever called by the user's activation (§6).
  const retry = submitResult?.status === 'error' ? submitResult.retry : undefined

  if (!messages.length) return null
  return (
    <div className="flex flex-col items-start gap-2">
      <div role="alert" className="text-sm text-destructive">
        <ul>
          {messages.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      </div>
      {retry && (
        <Button type="button" variant="outline" size="sm" onClick={() => retry()}>
          {labels.retry}
        </Button>
      )}
    </div>
  )
}
