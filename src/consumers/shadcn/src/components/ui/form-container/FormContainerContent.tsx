import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function FormContainerContent({ className, ...props }: ComponentProps<'div'>) {
  return <div {...props} className={cn('flex flex-col gap-3', className)} />
}
