/**
 * Prevents user edits during submission without changing the submit data (spec §8, Editing During
 * Submission; A-21). `inert` keeps values in `FormData`, unlike `disabled`.
 */
export class EditLock {
  private readonly locked = new Set<HTMLElement>()

  /** Whole regions, plus form-owned controls that lie outside them. May be called repeatedly. */
  apply(form: HTMLFormElement, regions: HTMLElement[]): void {
    for (const region of regions) this.lock(region)
    for (const control of form.elements) {
      if (!(control instanceof HTMLElement) || !holdsData(control)) continue
      if (!regions.some((region) => region.contains(control))) this.lock(control)
    }
  }

  release(): void {
    for (const element of this.locked) element.inert = false
    this.locked.clear()
  }

  private lock(element: HTMLElement): void {
    if (element.inert) return // the consumer's own `inert` stays theirs
    element.inert = true
    this.locked.add(element)
  }
}

/** Named controls that contribute to `new FormData(form)`: not buttons. */
function holdsData(control: HTMLElement): boolean {
  if (control instanceof HTMLButtonElement || control instanceof HTMLFieldSetElement) return false
  if (control instanceof HTMLInputElement && ['button', 'submit', 'reset', 'image'].includes(control.type)) {
    return false
  }
  return control.hasAttribute('name')
}
