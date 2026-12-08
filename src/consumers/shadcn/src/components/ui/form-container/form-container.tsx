import { createPortal } from 'react-dom'
import { ContainerRegions } from './container-regions'
import { InternalsContext, SlotContext } from './context'
import { InlineShell } from './inline-shell'
import { PositionedShell } from './positioned-shell'
import { SurfaceHost } from './surface-host'
import type { FormContainerProps } from './types'
import { useFormContainer } from './use-form-container'

/** A form in a modal, sheet, drawer or inline (Form Container Specification v0.9.0). */
export function FormContainer(props: FormContainerProps) {
  const {
    // Everything the container reads; the rest goes to the container element.
    ref,
    position,
    open,
    onOpenChange,
    onSubmit,
    onCloseStart,
    onDirtyChange,
    onDirtyInactivity,
    onCloseComplete,
    title,
    formKey,
    mobilePosition,
    footerPlacement = 'insideForm',
    closeOnSuccess = true,
    preventCloseWhenDirty = false,
    // The content is only ever rendered while open, so there is nothing to render eagerly.
    lazy,
    debounceMs = 300,
    dirtyInactivityMs,
    description,
    titleLevel = 2,
    mobileBreakpoint = 768,
    closeOnInteractOutside = true,
    nativeValidation = true,
    labels,
    className,
    contentClassName,
    children,
    header,
    footer,
    notifications,
    ...attributes
  } = props

  const container = useFormContainer({
    ref,
    position,
    open,
    onOpenChange,
    onSubmit,
    onCloseStart,
    onDirtyChange,
    onDirtyInactivity,
    onCloseComplete,
    title,
    formKey,
    mobilePosition,
    footerPlacement,
    closeOnSuccess,
    preventCloseWhenDirty,
    lazy,
    debounceMs,
    dirtyInactivityMs,
    description,
    titleLevel,
    mobileBreakpoint,
    labels,
    children,
    header,
  })
  const { slotProps, internals, effectivePosition, isOpen, surface } = container

  const regions = (
    <ContainerRegions
      contentClassName={contentClassName}
      nativeValidation={nativeValidation}
      content={children}
      header={header}
      footer={footer}
      notifications={notifications}
    />
  )

  // The regions are rendered once, into an element that moves from shell to shell, so a change
  // between inline and positioned keeps the form (§10.1). On the server, and while hydrating,
  // there is no such element and the shell renders them itself.
  const body = surface.element ? <SurfaceHost onAttach={surface.attach} onDetach={surface.detach} /> : regions
  // The handlers given to the container still see events from the content: React also delivers
  // them to the elements around the surface. What the content portals elsewhere is only seen here.
  const portal = surface.element && surface.rendered && createPortal(
    <div
      className="contents"
      onPointerDownCapture={(event) => surface.markInside(event.nativeEvent)}
    >
      {regions}
    </div>,
    surface.element,
  )

  return (
    <SlotContext value={slotProps}>
      <InternalsContext value={internals}>
        {effectivePosition === 'inline' ? (
          <InlineShell {...attributes} open={isOpen} className={className}>
            {body}
          </InlineShell>
        ) : (
          <PositionedShell
            attributes={attributes}
            className={className}
            open={isOpen}
            position={effectivePosition}
            closeOnInteractOutside={closeOnInteractOutside}
            onCloseRequest={container.closeRequest}
            onSurfaceChange={container.setSurfaceMounted}
            isInside={surface.isInside}
            onReturnFocus={container.returnFocus}
          >
            {body}
          </PositionedShell>
        )}
        {portal}
      </InternalsContext>
    </SlotContext>
  )
}
