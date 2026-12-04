import type { Lesson } from '../lib/lesson.ts'
import { drawer } from './01-drawer.ts'
import { doubleSubmit } from './03-double-submit.ts'
import { serverErrors } from './04-server-errors.ts'
import { lostWork } from './05-lost-work.ts'
import { lateLoad } from './06-late-load.ts'

export const lessons: Lesson[] = [drawer, doubleSubmit, serverErrors, lostWork, lateLoad]
