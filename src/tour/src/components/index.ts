import { TourCode } from './tour-code.ts'
import { TourCompare } from './tour-compare.ts'
import { TourInspector } from './tour-inspector.ts'
import { TourLesson } from './tour-lesson.ts'
import { TourShell } from './tour-shell.ts'
import { TourSteps } from './tour-steps.ts'

const elements = {
  'tour-shell': TourShell,
  'tour-lesson': TourLesson,
  'tour-compare': TourCompare,
  'tour-inspector': TourInspector,
  'tour-code': TourCode,
  'tour-steps': TourSteps,
}

for (const [name, element] of Object.entries(elements)) {
  if (!customElements.get(name)) customElements.define(name, element)
}

declare global {
  interface HTMLElementTagNameMap {
    'tour-shell': TourShell
    'tour-lesson': TourLesson
    'tour-compare': TourCompare
    'tour-inspector': TourInspector
    'tour-code': TourCode
    'tour-steps': TourSteps
  }
}
