/** The shared wiring for an FCS demo: the tour owns `open`. */
import type { FcsFormContainer } from '@form-container-spec/lit'
import { observe, type Observer } from './observe.ts'

/** Assigns `setup` (slots and callbacks before `open`), and returns an observer of the element. */
export function mountFcs(el: FcsFormContainer, setup: Partial<FcsFormContainer>): Observer {
  Object.assign(el, setup)
  if (!el.onOpenChange) {
    el.onOpenChange = (open) => {
      el.open = open
    }
  }
  return observe(el)
}
