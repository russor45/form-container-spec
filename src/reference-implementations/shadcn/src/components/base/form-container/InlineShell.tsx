import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export function InlineShell({ open, className, children, ...attributes }: HTMLAttributes<HTMLDivElement> & { open: boolean }) {
  if (!open) return null
  // `tabIndex={-1}` gives focus somewhere to stay while the content is inert.
  return (
    <div {...attributes} className={cn('flex flex-col gap-4 outline-none', className)} tabIndex={-1}>
      {children}
    </div>
  )
}
