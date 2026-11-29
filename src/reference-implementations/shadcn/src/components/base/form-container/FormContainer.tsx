import { ContainerRegions } from './ContainerRegions.js'
import { InternalsContext, SlotContext } from './context.js'
import { InlineShell } from './InlineShell.js'
import { PositionedShell } from './PositionedShell.js'
import type { FormContainerProps } from './types.js'
import { useFormContainer } from './useFormContainer.js'

/** A form in a modal, sheet, drawer or inline (Form Container Protocol v0.2.0). */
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
    onCloseComplete,
    title,
    mobilePosition,
    footerPlacement = 'insideForm',
    closeOnSuccess = true,
    preventCloseWhenDirty = false,
    // The content is only ever rendered while open, so there is nothing to render eagerly.
    lazy,
    debounceMs = 300,
    description,
    titleLevel = 2,
    mobileBreakpoint = 768,
    closeOnInteractOutside = true,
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
    onCloseComplete,
    title,
    mobilePosition,
    footerPlacement,
    closeOnSuccess,
    preventCloseWhenDirty,
    lazy,
    debounceMs,
    description,
    titleLevel,
    mobileBreakpoint,
    labels,
    children,
    header,
  })
  const { slotProps, internals, effectivePosition, isOpen } = container

  const regions = (
    <ContainerRegions
      contentClassName={contentClassName}
      content={children}
      header={header}
      footer={footer}
      notifications={notifications}
    />
  )

  return (
    <SlotContext value={slotProps}>
      <InternalsContext value={internals}>
        {effectivePosition === 'inline' ? (
          <InlineShell {...attributes} open={isOpen} className={className}>
            {regions}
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
          >
            {regions}
          </PositionedShell>
        )}
      </InternalsContext>
    </SlotContext>
  )
}
