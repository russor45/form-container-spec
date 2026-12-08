import { inject, type InjectionKey, type Ref } from 'vue'
import type {
  FooterPlacement,
  FormContainerLabels,
  FormContainerSlotProps,
} from './types.js'

/** Wiring between the container and its own region components. Not part of the public API. */
export interface FormContainerInternals {
  readonly labels: FormContainerLabels
  readonly title: string
  readonly description: string | undefined
  readonly titleLevel: number
  readonly positioned: boolean
  readonly footerPlacement: FooterPlacement
  /** `false` sets `novalidate` on the form. */
  readonly nativeValidation: boolean
  /** The user may not edit values right now. */
  readonly locked: boolean
  readonly openingId: number
  readonly hasDescription: boolean
  readonly form: Ref<HTMLFormElement | null>
  setForm(form: HTMLFormElement, openingId: number): void
  unsetForm(form: HTMLFormElement): void
  setRegion(name: 'header' | 'content' | 'footer', element: HTMLElement | null): void
  registerDescription(): () => void
  handleSubmit(event: Event): void
  handleValueChange(): void
  handleReset(): void
}

export const contextKey: InjectionKey<Readonly<FormContainerSlotProps>> = Symbol('FormContainer')
export const internalsKey: InjectionKey<FormContainerInternals> = Symbol('FormContainerInternals')

function required<T>(value: T | undefined, consumer: string): T {
  if (value === undefined) throw new Error(`${consumer} must be used inside <FormContainer>.`)
  return value
}

/** Reactive state, ids and actions of the nearest `FormContainer` (spec §7, §11). */
export function useFormContainerContext(): Readonly<FormContainerSlotProps> {
  return required(inject(contextKey, undefined), 'useFormContainerContext()')
}

export function useInternals(): FormContainerInternals {
  return required(inject(internalsKey, undefined), 'This component')
}
