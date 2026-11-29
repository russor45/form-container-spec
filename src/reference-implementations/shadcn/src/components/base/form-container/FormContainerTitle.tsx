import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { useFormContainerContext, useInternals } from './context.js'

export function FormContainerTitle({
  level,
  className,
  children,
  ...props
}: ComponentProps<'h2'> & {
  /** Heading level; defaults to the container's `titleLevel`. */
  level?: 1 | 2 | 3 | 4 | 5 | 6
}) {
  const { titleId } = useFormContainerContext()
  const { title, titleLevel } = useInternals()
  const Heading = `h${level ?? titleLevel}` as 'h2'

  return (
    <Heading {...props} id={titleId} className={cn('text-lg font-semibold leading-tight', className)}>
      {children ?? title}
    </Heading>
  )
}
