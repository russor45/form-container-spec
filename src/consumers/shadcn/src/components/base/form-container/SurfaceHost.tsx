import { useLayoutEffect, useRef } from 'react'

interface SurfaceHostProps {
  /** Both must keep their identity: a new one would move the surface again. */
  onAttach: (host: HTMLElement) => void
  onDetach: () => void
}

// The shell's empty place for the surface that holds the regions. The cleanup runs while this
// element is still in the document, so what has focus can still be read.
export function SurfaceHost({ onAttach, onDetach }: SurfaceHostProps) {
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    onAttach(host.current!)
    return onDetach
  }, [onAttach, onDetach])
  return <div ref={host} className="contents" />
}
