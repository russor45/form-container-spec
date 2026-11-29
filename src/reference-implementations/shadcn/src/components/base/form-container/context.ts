import { createContext, useContext } from 'react'
import type { FooterPlacement, FormContainerLabels, FormContainerSlotProps } from './types.js'

export type RegionName = 'header' | 'content' | 'footer'

/** Functions with a stable identity, so effects can depend on them. */
export interface FormContainerWiring {
  getForm: () => HTMLFormElement | null
  setForm: (form: HTMLFormElement, openingId: number) => void
  unsetForm: (form: HTMLFormElement) => void
  setRegion: (name: RegionName, element: HTMLElement | null) => void
  registerDescription: () => () => void
  handleSubmit: (event: Event) => void
  handleValueChange: (event: Event) => void
  handleReset: () => void
}

/** Wiring between the container and its own region components. Not part of the public API. */
export interface FormContainerInternals {
  labels: FormContainerLabels
  title: string
  description: string | undefined
  titleLevel: number
  positioned: boolean
  footerPlacement: FooterPlacement
  /** The user may not edit values right now. */
  locked: boolean
  openingId: number
  hasDescription: boolean
  wiring: FormContainerWiring
}

export const SlotContext = createContext<FormContainerSlotProps | null>(null)
export const InternalsContext = createContext<FormContainerInternals | null>(null)

function required<T>(value: T | null, consumer: string): T {
  if (value === null) throw new Error(`${consumer} must be used inside <FormContainer>.`)
  return value
}

/** State, ids and actions of the nearest `FormContainer` (protocol §7, §11). */
export function useFormContainerContext(): Readonly<FormContainerSlotProps> {
  return required(useContext(SlotContext), 'useFormContainerContext()')
}

export function useInternals(): FormContainerInternals {
  return required(useContext(InternalsContext), 'This component')
}
