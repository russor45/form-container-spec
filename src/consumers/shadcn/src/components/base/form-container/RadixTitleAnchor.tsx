import { Dialog } from 'radix-ui'

/**
 * Radix Dialog 1.1 warns unless an element carries the title id it generates itself, and offers no
 * way to set that id. This stands in for it: hidden, not a heading, and referenced by nothing.
 * The dialog keeps its `aria-labelledby` on the container's own heading.
 */
export function RadixTitleAnchor() {
  return (
    <Dialog.Title asChild>
      <span hidden />
    </Dialog.Title>
  )
}
