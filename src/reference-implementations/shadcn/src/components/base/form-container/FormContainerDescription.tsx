import { useLayoutEffect, type ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context.js'

export function FormContainerDescription({ className, ...props }: ComponentProps<'p'>) {
  const { descriptionId } = useFormContainerContext()
  const { wiring } = useInternals()
  useLayoutEffect(() => wiring.registerDescription(), [wiring])

  return <p {...props} id={descriptionId} className={cn('text-sm text-muted-foreground', className)} />
}
