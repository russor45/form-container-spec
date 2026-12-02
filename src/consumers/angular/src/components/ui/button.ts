import { computed, Directive, input } from '@angular/core'

type Variant = 'default' | 'outline' | 'ghost'
type Size = 'default' | 'icon'

/** The page's buttons: `<button appButton variant="outline">`. Styles are in `styles.css`. */
@Directive({
  selector: 'button[appButton]',
  host: { '[class]': 'classes()' },
})
export class Button {
  readonly variant = input<Variant>('default')
  readonly size = input<Size>('default')
  protected readonly classes = computed(() => `btn btn-${this.variant()} btn-${this.size()}`)
}
