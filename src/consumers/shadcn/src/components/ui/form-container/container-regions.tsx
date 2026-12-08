import { useCallback } from 'react'
import { useFormContainerContext, useInternals } from './context'
import { DefaultFooter } from './default-footer'
import { DefaultHeader } from './default-header'
import { DefaultNotifications } from './default-notifications'
import { FormContainerForm } from './form-container-form'
import type { FormContainerProps } from './types'

interface ContainerRegionsProps extends Pick<FormContainerProps, 'header' | 'footer' | 'notifications'> {
  content: FormContainerProps['children']
  contentClassName?: string
  nativeValidation: boolean
}

export function ContainerRegions({ content, contentClassName, nativeValidation, header, footer, notifications }: ContainerRegionsProps) {
  const slot = useFormContainerContext()
  const { openingId, footerPlacement, wiring } = useInternals()
  const footerOutside = footerPlacement === 'outsideForm'
  const setHeader = useCallback((element: HTMLElement | null) => wiring.setRegion('header', element), [wiring])
  const setFooter = useCallback((element: HTMLElement | null) => wiring.setRegion('footer', element), [wiring])

  // A default stands in for an absent slot only (§8.1): a supplied slot may render nothing.
  const footerContent = footer ? footer(slot) : <DefaultFooter />

  return (
    <>
      <div ref={setHeader} data-fc-region="header">
        {header ? header(slot) : <DefaultHeader />}
      </div>
      {/* Keyed per opening, so values held by the DOM never carry into a later opening (§8). */}
      <FormContainerForm
        key={openingId}
        openingId={openingId}
        contentClassName={contentClassName}
        nativeValidation={nativeValidation}
        content={typeof content === 'function' ? content(slot) : content}
        notifications={notifications ? notifications(slot) : <DefaultNotifications />}
        footer={footerOutside ? undefined : footerContent}
      />
      {footerOutside && (
        <div ref={setFooter} data-fc-region="footer" className="flex flex-wrap justify-end gap-2">
          {footerContent}
        </div>
      )}
    </>
  )
}
