import { useEffect } from 'react'

interface SurfaceLifetimeProps {
  /** Must keep its identity: a new one would report an unmount that did not happen. */
  onChange: (mounted: boolean) => void
}

// Radix Presence unmounts the dialog content only after its exit animation, so the
// lifetime of a child tells when the exit transition has completed (#12).
export function SurfaceLifetime({ onChange }: SurfaceLifetimeProps) {
  useEffect(() => {
    onChange(true)
    return () => onChange(false)
  }, [onChange])
  return null
}
