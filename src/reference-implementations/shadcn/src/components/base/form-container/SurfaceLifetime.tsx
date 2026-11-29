import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'

interface SurfaceLifetimeProps {
  /** Must keep its identity: a new one would report an unmount that did not happen. */
  onChange: (mounted: boolean) => void
  /** Receives the element that had focus before the surface was in the document. */
  onAppear: (focused: Element | null) => void
  children: ReactNode
}

// Radix Presence unmounts the dialog content only after its exit animation, so the
// lifetime of a child tells when the exit transition has completed (#12).
export function SurfaceLifetime({ onChange, onAppear, children }: SurfaceLifetimeProps) {
  // Read while rendering: `autoFocus` moves focus as soon as the content is committed.
  const [focused] = useState(() => document.activeElement)
  useLayoutEffect(() => onAppear(focused))
  useEffect(() => {
    onChange(true)
    return () => onChange(false)
  }, [onChange])
  return children
}
