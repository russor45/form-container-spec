import { X } from 'lucide-react'
import { Button } from '@/registry/new-york-v4/ui/button'
import { useFormContainerContext, useInternals } from './context'
import { FormContainerDescription } from './form-container-description'
import { FormContainerTitle } from './form-container-title'

export function DefaultHeader() {
  const { requestClose } = useFormContainerContext()
  const { description, positioned, labels } = useInternals()

  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <FormContainerTitle />
        {description && <FormContainerDescription>{description}</FormContainerDescription>}
      </div>
      {positioned && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={labels.close}
          onClick={() => requestClose('close-button')}
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}
