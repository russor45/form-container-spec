import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context'
import { useScrollableTabStop } from './use-scrollable-tab-stop'

interface FormContainerFormProps {
  openingId: number
  contentClassName?: string
  /** `false` sets `noValidate` on the form. */
  nativeValidation: boolean
  content: ReactNode
  notifications: ReactNode
  /** Absent when the footer is outside the form. */
  footer?: ReactNode
}

// `click` is here for controls such as Radix Checkbox, whose hidden input reports nothing else.
const VALUE_EVENTS = ['input', 'change', 'click'] as const

export function FormContainerForm({ openingId, contentClassName, nativeValidation, content, notifications, footer }: FormContainerFormProps) {
  const { formId, titleId, descriptionId } = useFormContainerContext()
  const { locked, positioned, hasDescription, footerPlacement, wiring } = useInternals()
  const formRef = useRef<HTMLFormElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const footerInside = footerPlacement === 'insideForm'

  // Native listeners: they see events from the DOM form only, not from portalled React children.
  useLayoutEffect(() => {
    const form = formRef.current!
    const listening = new AbortController()
    const { signal } = listening
    form.addEventListener('submit', wiring.handleSubmit, { signal })
    form.addEventListener('reset', wiring.handleReset, { capture: true, signal })
    // Listeners run in both phases so a handler that stops propagation cannot hide a change.
    for (const type of VALUE_EVENTS) {
      form.addEventListener(type, wiring.handleValueChange, { signal })
      form.addEventListener(type, wiring.handleValueChange, { capture: true, signal })
    }
    wiring.setRegion('content', contentRef.current)
    wiring.setForm(form, openingId)
    return () => {
      listening.abort()
      wiring.unsetForm(form)
    }
  }, [wiring, openingId])

  useLayoutEffect(() => {
    if (!footerInside) return
    wiring.setRegion('footer', footerRef.current)
  }, [wiring, footerInside])

  useScrollableTabStop(contentRef)

  return (
    <form
      id={formId}
      ref={formRef}
      className="flex min-h-0 flex-1 flex-col gap-4"
      noValidate={!nativeValidation}
      aria-busy={locked || undefined}
      // Only the inline form is named: a named form inside a dialog would become a landmark.
      aria-labelledby={positioned ? undefined : titleId}
      aria-describedby={!positioned && hasDescription ? descriptionId : undefined}
    >
      {/* The padding keeps focus rings of edge controls from being clipped by the scroll container. */}
      <div
        ref={contentRef}
        data-fc-region="content"
        className={cn('-m-1 min-h-0 flex-1 overflow-y-auto p-1', contentClassName)}
        inert={locked}
      >
        {content}
      </div>
      <div data-fc-region="notifications" role="status" tabIndex={-1}>
        {notifications}
      </div>
      {footerInside && (
        <div ref={footerRef} data-fc-region="footer" className="flex flex-wrap justify-end gap-2">
          {footer}
        </div>
      )}
    </form>
  )
}
