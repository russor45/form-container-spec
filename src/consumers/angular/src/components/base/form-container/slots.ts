/** The four slots of §11, as templates that receive the slot data. */
import { Directive, inject, InjectionToken, TemplateRef } from '@angular/core'
import type { FcsSlotData } from './types'

/** Slot data is available as `let-data` and as named variables, for example `let-formId="formId"`. */
export type FcsSlotContext = FcsSlotData & { readonly $implicit: FcsSlotData }

/** The container a slot template is declared in, which keeps a nested container's slots its own. */
export const FCS_OWNER = new InjectionToken<object>('FcsOwner')

abstract class SlotTemplate {
  readonly template = inject<TemplateRef<FcsSlotContext>>(TemplateRef)
  readonly owner = inject(FCS_OWNER, { optional: true })
}

/** Form fields and interactive content, rendered inside the container's `<form>`. Required. */
@Directive({ selector: 'ng-template[fcsContent]' })
export class FcsContent extends SlotTemplate {
  static ngTemplateContextGuard(_slot: FcsContent, _context: unknown): _context is FcsSlotContext {
    return true
  }
}

/** Replaces the default header. Render one heading with `[id]="titleId"`. */
@Directive({ selector: 'ng-template[fcsHeader]' })
export class FcsHeader extends SlotTemplate {
  static ngTemplateContextGuard(_slot: FcsHeader, _context: unknown): _context is FcsSlotContext {
    return true
  }
}

/** Replaces the default footer. With `outsideForm`, submit buttons need `[attr.form]="formId"`. */
@Directive({ selector: 'ng-template[fcsFooter]' })
export class FcsFooter extends SlotTemplate {
  static ngTemplateContextGuard(_slot: FcsFooter, _context: unknown): _context is FcsSlotContext {
    return true
  }
}

/** Replaces the default messages. Present every error and blocked message as text. */
@Directive({ selector: 'ng-template[fcsNotifications]' })
export class FcsNotifications extends SlotTemplate {
  static ngTemplateContextGuard(_slot: FcsNotifications, _context: unknown): _context is FcsSlotContext {
    return true
  }
}

export const FCS_SLOTS = [FcsContent, FcsHeader, FcsFooter, FcsNotifications] as const
