import { InjectionToken, makeEnvironmentProviders, type EnvironmentProviders } from '@angular/core'

export interface FcsLabels {
  /** Default header title. */
  title: string
  /** Default footer submit button. */
  submit: string
  /** Default footer cancel button. */
  cancel: string
  /** Retry button in the default notifications. */
  retry: string
  /** Shown when `submitHandler` throws, rejects or returns something unrecognised. */
  failure: string
}

export interface FcsConfig {
  /** A viewport narrower than this many CSS pixels is mobile (§5). */
  mobileBreakpoint: number
  labels: FcsLabels
}

export interface FcsConfigOverrides {
  mobileBreakpoint?: number
  labels?: Partial<FcsLabels>
}

const DEFAULTS: FcsConfig = {
  mobileBreakpoint: 768,
  labels: {
    title: 'Form',
    submit: 'Save',
    cancel: 'Cancel',
    retry: 'Try again',
    failure: 'The form could not be submitted. Please try again.',
  },
}

export const FCS_CONFIG = new InjectionToken<FcsConfig>('FcsConfig', { factory: () => DEFAULTS })

/** Sets the breakpoint and the default texts, for an application or a route. Empty labels are ignored. */
export function provideFormContainer(overrides: FcsConfigOverrides): EnvironmentProviders {
  const labels = { ...DEFAULTS.labels }
  for (const key of Object.keys(labels) as Array<keyof FcsLabels>) {
    const label = overrides.labels?.[key]
    if (label?.trim()) labels[key] = label
  }
  const config: FcsConfig = {
    mobileBreakpoint: overrides.mobileBreakpoint ?? DEFAULTS.mobileBreakpoint,
    labels,
  }
  return makeEnvironmentProviders([{ provide: FCS_CONFIG, useValue: config }])
}
