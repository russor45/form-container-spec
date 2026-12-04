import { html } from 'lit'
import type { Position, SlotData } from '@form-container-spec/lit'
import { FcsDemo } from '../lib/demo.ts'
import type { Lesson } from '../lib/lesson.ts'
import { SPEC } from '../lib/spec-links.ts'
import '../naive/typical-reposition.ts'

const POSITIONS: Position[] = ['center', 'left', 'right', 'top', 'bottom', 'inline']

class DrawerDemo extends FcsDemo {
  setup() {
    const el = this.fcs
    return {
      position: 'center' as const,
      slots: {
        header: ({ titleId, requestClose }: SlotData) => html`<div class="flex items-start gap-3">
          <h2 id=${titleId} class="flex-1">Edit profile</h2>
          <label class="header-select">
            Position
            <select
              data-position-select
              @change=${(e: Event) => {
                el.position = (e.target as HTMLSelectElement).value as Position
              }}
            >
              ${POSITIONS.map((p) => html`<option value=${p} ?selected=${el.position === p}>${p}</option>`)}
            </select>
          </label>
          <button type="button" class="icon-btn" data-close aria-label="Close" @click=${() => requestClose('close-button')}>
            ✕
          </button>
        </div>`,
        content: () => html`<label>Name <input name="name" autocomplete="off" /></label>
          <label>Email <input name="email" type="email" autocomplete="off" /></label>`,
      },
      onSubmit: () => undefined,
    }
  }
}
customElements.define('l01-drawer-demo', DrawerDemo)

export const drawer: Lesson = {
  slug: 'drawer',
  number: 1,
  title: 'Moving a form into a drawer means rebuilding it',
  why: 'Dialogs, side panels, bottom sheets and inline forms usually come from different components, each with its own props and quirks. Moving a form between them is a rewrite, and switching while it is open throws the typing away.',
  steps: [
    { text: 'Open both forms and type your name.', done: (log) => log.some((e) => e.kind === 'dirty-change' && e.detail === 'true') },
    { text: 'Switch the position while the form is open: right, bottom, then inline.' },
    { text: 'Close FormContainer with its ✕ button and look at the reason in the log.', done: (log) => log.some((e) => e.detail === 'closed: close-button') },
  ],
  demo: (ctx) => html`<tour-compare
    .typical=${html`<typical-reposition></typical-reposition>`}
    .fcs=${html`<l01-drawer-demo .ctx=${ctx}></l01-drawer-demo>`}
  ></tour-compare>`,
  whatHappened:
    'One prop picks the container: center, left, right, top, bottom or inline. Changing it while open moves the same form, so the values, the dirty state and the focus stay. Below 768px, side and top panels become a bottom sheet by default (mobilePosition overrides it). The header is your own slot, so the position switcher and the ✕ live inside the container.',
  code: {
    source: `<FormContainer
  position={position}          // 'center' | 'left' | 'right' | 'top' | 'bottom' | 'inline'
  mobilePosition="bottom"      // optional: the default mapping already does this
  open={open}
  onOpenChange={(open, details) => setOpen(open)}  // details.reason: 'close-button', ...
  onSubmit={(data) => api.save(data)}
  header={({ titleId, requestClose }) => (
    <>
      <h2 id={titleId}>Edit profile</h2>
      <button onClick={() => requestClose('close-button')}>✕</button>
    </>
  )}
>
  <ProfileFields />
</FormContainer>`,
    highlight: [2, 3],
  },
  more: [{ label: '§10.1 Position Changes', href: `${SPEC}#position-changes` }],
  spec: { label: '§3 Position-Based Containers', href: `${SPEC}#3-position-based-containers` },
}
