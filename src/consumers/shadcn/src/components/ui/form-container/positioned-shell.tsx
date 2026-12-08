import { Dialog } from 'radix-ui'
import { useEffect, useRef, type ComponentProps, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context'
import { escapeIsCloseRequest } from './escape'
import { overlayClasses, positionVariants } from './position-variants'
import { RadixTitleAnchor } from './radix-title-anchor'
import { SurfaceLifetime } from './surface-lifetime'
import type { Position } from './types'

type ContentProps = ComponentProps<typeof Dialog.Content>

interface PositionedShellProps {
  attributes: HTMLAttributes<HTMLDivElement>
  className?: string
  open: boolean
  position: Exclude<Position, 'inline'>
  closeOnInteractOutside: boolean
  onCloseRequest: (reason: 'escape' | 'outside') => void
  onSurfaceChange: (mounted: boolean) => void
  /** Whether a pointer event came from the content, which React renders outside this dialog. */
  isInside: (event: Event) => boolean
  /** The surface left the document: focus may be returned to the opener. */
  onReturnFocus: () => void
  children: ReactNode
}

const prevent = (event: Event): void => event.preventDefault()

export function PositionedShell({
  attributes,
  className,
  open,
  position,
  closeOnInteractOutside,
  onCloseRequest,
  onSurfaceChange,
  isInside,
  onReturnFocus,
  children,
}: PositionedShellProps) {
  const { titleId, descriptionId } = useFormContainerContext()
  const { hasDescription } = useInternals()
  const content = useRef<HTMLDivElement>(null)
  /** Escape presses Radix gave to this dialog, the topmost layer, and what the content did with them. */
  const escapes = useRef(new WeakMap<Event, { prevented: boolean }>())

  // Radix calls this while the event is still on its way to the content. Cancelling it here keeps
  // Radix from dismissing, so a later `preventDefault()` has to be recorded to be seen.
  const onEscapeKeyDown: ContentProps['onEscapeKeyDown'] = (event) => {
    event.preventDefault()
    const escape = { prevented: false }
    escapes.current.set(event, escape)
    // An event that cannot be cancelled is cancelled again by Radix, which says nothing about the content.
    if (!event.cancelable) return
    Object.defineProperty(event, 'preventDefault', {
      configurable: true,
      value: () => {
        escape.prevented = true
      },
    })
  }

  // Decided once the content has had the event. One it stopped never arrives, and so is handled.
  useEffect(() => {
    if (!open) return
    const decide = (event: KeyboardEvent): void => {
      const escape = escapes.current.get(event)
      const container = content.current
      if (!escape || !container) return
      const path = event.composedPath()
      // A press on the page itself means focus was lost; it still belongs to the topmost dialog.
      const orphaned = path[0] === document.body || path[0] === document.documentElement
      if (!orphaned && !path.includes(container)) return
      if (escapeIsCloseRequest(event, container, escape.prevented)) onCloseRequest('escape')
    }
    document.addEventListener('keydown', decide)
    return () => document.removeEventListener('keydown', decide)
  }, [open, onCloseRequest])

  const onPointerDownOutside: ContentProps['onPointerDownOutside'] = (event) => {
    event.preventDefault()
    if (isInside(event.detail.originalEvent)) return
    const { button, ctrlKey } = event.detail.originalEvent
    // A context-menu click is not an intent to close.
    if (button === 0 && !ctrlKey && closeOnInteractOutside) onCloseRequest('outside')
  }

  // Radix only returns focus to a `Dialog.Trigger`, and this dialog has none.
  const onCloseAutoFocus = (event: Event): void => {
    event.preventDefault()
    // Also dispatched by StrictMode's trial unmount, while the surface stays in the document.
    if ((event.target as Element).isConnected) return
    onReturnFocus()
  }

  // Every dismissal is cancelled: only the consumer changes `open` (§8, Control Model).
  return (
    <Dialog.Root open={open} modal>
      <Dialog.Portal>
        <Dialog.Overlay data-fc-overlay="" className={overlayClasses} />
        <Dialog.Content
          {...attributes}
          ref={content}
          className={cn(positionVariants({ position }), className)}
          data-fc-position={position}
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={hasDescription ? descriptionId : undefined}
          onOpenAutoFocus={prevent}
          onCloseAutoFocus={onCloseAutoFocus}
          onEscapeKeyDown={onEscapeKeyDown}
          onPointerDownOutside={onPointerDownOutside}
          onFocusOutside={prevent}
          onInteractOutside={prevent}
        >
          {children}
          <SurfaceLifetime onChange={onSurfaceChange} />
          <RadixTitleAnchor />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
