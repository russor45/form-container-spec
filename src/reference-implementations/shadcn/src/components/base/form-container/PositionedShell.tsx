import { Dialog } from 'radix-ui'
import { useRef, type ComponentProps, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context.js'
import { overlayClasses, positionVariants } from './positionVariants.js'
import { RadixTitleAnchor } from './RadixTitleAnchor.js'
import { SurfaceLifetime } from './SurfaceLifetime.js'
import type { Position } from './types.js'

type ContentProps = ComponentProps<typeof Dialog.Content>

interface PositionedShellProps {
  attributes: HTMLAttributes<HTMLDivElement>
  className?: string
  open: boolean
  position: Exclude<Position, 'inline'>
  closeOnInteractOutside: boolean
  onCloseRequest: (reason: 'escape' | 'outside') => void
  onSurfaceChange: (mounted: boolean) => void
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
  children,
}: PositionedShellProps) {
  const { titleId, descriptionId } = useFormContainerContext()
  const { hasDescription } = useInternals()
  /** What had focus when the surface appeared, to return it there on close. */
  const opener = useRef<Element | null>(null)

  const onEscapeKeyDown: ContentProps['onEscapeKeyDown'] = (event) => {
    event.preventDefault()
    // Escape while composing text cancels the composition, not the container.
    if (!event.isComposing) onCloseRequest('escape')
  }

  const onPointerDownOutside: ContentProps['onPointerDownOutside'] = (event) => {
    event.preventDefault()
    const { button, ctrlKey } = event.detail.originalEvent
    // A context-menu click is not an intent to close.
    if (button === 0 && !ctrlKey && closeOnInteractOutside) onCloseRequest('outside')
  }

  // Radix only returns focus to a `Dialog.Trigger`, and this dialog has none.
  const onCloseAutoFocus = (event: Event): void => {
    event.preventDefault()
    // Also dispatched by StrictMode's trial unmount, while the surface stays in the document.
    if ((event.target as Element).isConnected) return
    const target = opener.current
    const active = document.activeElement
    // Leave focus alone if something else has taken it since.
    if (target instanceof HTMLElement && target.isConnected && (!active || active === document.body)) {
      target.focus()
    }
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
          <SurfaceLifetime
            onChange={onSurfaceChange}
            onAppear={(focused) => {
              opener.current = focused
            }}
          >
            {children}
          </SurfaceLifetime>
          <RadixTitleAnchor />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
