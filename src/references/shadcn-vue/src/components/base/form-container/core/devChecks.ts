import { devWarn } from '../../../../utils/dev.js'

export interface CheckedRegions {
  header: HTMLElement | null
  form: HTMLFormElement | null
  content: HTMLElement | null
  footer: HTMLElement | null
  titleId: string
  hasHeaderSlot: boolean
}

const BUTTON_TYPES = new Set(['button', 'submit', 'reset', 'image'])

/** Development-time checks for consumer requirements the container can observe. */
export function checkConsumerMarkup(regions: CheckedRegions): void {
  const { header, form, content, footer, titleId, hasHeaderSlot } = regions

  if (hasHeaderSlot && header) {
    const matches = header.querySelectorAll(`[id="${titleId}"]`)
    if (matches.length !== 1 || !/^H[1-6]$/.test(matches[0]!.tagName)) {
      devWarn(`The header slot must render exactly one native heading with id="${titleId}" (the titleId slot prop).`)
    }
  }

  if (!form || !content) return

  if (content.querySelector('form')) {
    devWarn('Found a nested <form> in the content slot. The container renders the only <form>.')
  }

  const stray = Array.from(form.elements).find((element) => {
    const control = element as HTMLInputElement
    // `form.elements` also lists fieldsets and outputs, which submit nothing.
    return control.matches('input, select, textarea') && control.name
      && !BUTTON_TYPES.has(control.type) && !content.contains(control)
  })
  if (stray) {
    devWarn(
      `The control named "${(stray as HTMLInputElement).name}" is outside the content region, `
      + 'so it stays editable during submission. Render form fields in the content slot.',
    )
  }

  if (footer && !form.contains(footer)) {
    const unlinked = Array.from(footer.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input'))
      .some((button) => (button.type === 'submit' || button.type === 'image') && button.form !== form)
    if (unlinked) {
      devWarn(`A submit button in an outsideForm footer is without form="${form.id}" (the formId slot prop).`)
    }
  }
}
