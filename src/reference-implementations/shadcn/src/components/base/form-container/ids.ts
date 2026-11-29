export interface IdClaim {
  id: string
  release(): void
}

// Shared through `globalThis`, so two bundled copies of the library still see each other.
const REGISTRY = Symbol.for('form-container-protocol.ids')

/**
 * Makes a framework id unique within the document. React's `useId()` restarts in every root,
 * so two roots on one page would otherwise produce the same ids (protocol §8.1).
 * On the server the id is returned unchanged, so the first claim in the browser hydrates cleanly.
 */
export function claimId(base: string): IdClaim {
  if (typeof window === 'undefined') return { id: base, release: () => {} }

  const store = globalThis as { [REGISTRY]?: Set<string> }
  const claimed = (store[REGISTRY] ??= new Set())
  let id = base
  for (let suffix = 2; claimed.has(id); suffix++) id = `${base}-${suffix}`
  claimed.add(id)
  return { id, release: () => void claimed.delete(id) }
}
