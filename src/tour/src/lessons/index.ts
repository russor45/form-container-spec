import type { Lesson } from '../lib/lesson.ts'
import { drawer } from './01-drawer.ts'
import { dirty } from './02-dirty.ts'
import { doubleSubmit } from './03-double-submit.ts'
import { serverErrors } from './04-server-errors.ts'
import { lostWork } from './05-lost-work.ts'
import { lateLoad } from './06-late-load.ts'
import { severalActions } from './07-several-actions.ts'
import { yourLook } from './08-your-look.ts'
import { accessibility } from './09-accessibility.ts'
import { valuesElsewhere } from './10-values-elsewhere.ts'
import { sandbox } from './11-sandbox.ts'

export const lessons: Lesson[] = [
  drawer,
  dirty,
  doubleSubmit,
  serverErrors,
  lostWork,
  lateLoad,
  severalActions,
  yourLook,
  accessibility,
  valuesElsewhere,
  sandbox,
]
