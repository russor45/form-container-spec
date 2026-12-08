import { useEffect, useState } from 'react'
import { Button } from '@/registry/new-york-v4/ui/button'
import { useFormContainerContext, useInternals } from './context'
import { resultMessages } from './field-messages'

export function DefaultNotifications() {
  const { submitResult, retry } = useFormContainerContext()
  const { labels, openingId, wiring } = useInternals()
  const [messages, setMessages] = useState<string[]>([])

  // Field labels are read from the DOM, so compute after rendering. This also inserts the text
  // into a live region that already exists.
  useEffect(() => {
    setMessages(resultMessages(submitResult, wiring.getForm(), labels.genericError))
  }, [submitResult, openingId, wiring, labels.genericError])

  // Only the user's activation submits again (§6).
  const retryable = submitResult?.status === 'error' && submitResult.retryable === true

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
      {retryable && (
        <Button type="button" variant="outline" size="sm" onClick={retry}>
          {labels.retry}
        </Button>
      )}
    </div>
  )
}
