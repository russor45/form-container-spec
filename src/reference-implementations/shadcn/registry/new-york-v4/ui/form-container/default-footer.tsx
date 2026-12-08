import { Button } from '@/registry/new-york-v4/ui/button'
import { useFormContainerContext, useInternals } from './context'

export function DefaultFooter() {
  const { formId, isSubmitting, requestClose } = useFormContainerContext()
  const { footerPlacement, labels } = useInternals()

  // DOM order is the visual order (§8.1): never reorder these with CSS.
  return (
    <>
      <Button type="button" variant="outline" onClick={() => requestClose('cancel')}>
        {labels.cancel}
      </Button>
      {/* `aria-disabled` rather than `disabled`, so a focused button keeps focus while submitting. */}
      <Button
        type="submit"
        form={footerPlacement === 'outsideForm' ? formId : undefined}
        aria-disabled={isSubmitting || undefined}
        className="aria-disabled:cursor-default aria-disabled:opacity-50"
      >
        {labels.submit}
      </Button>
    </>
  )
}
