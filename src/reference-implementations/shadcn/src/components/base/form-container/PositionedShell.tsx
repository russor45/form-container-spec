import { Dialog } from 'radix-ui'
import { type ComponentProps, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context'
import { overlayClasses, positionVariants } from './positionVariants'
import { RadixTitleAnchor } from './RadixTitleAnchor'
import { SurfaceLifetime } from './SurfaceLifetime'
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
  const onEscapeKeyDown: ContentProps['onEscapeKeyDown'] = (event) => {
    event.preventDefault()
    // Escape while composing text cancels the composition, not the container.
    if (!event.isComposing) onCloseRequest('escape')
  }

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
