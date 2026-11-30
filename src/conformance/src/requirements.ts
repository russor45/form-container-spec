/**
 * Every MUST and SHOULD statement in §3–§11 of spec/specification.md.
 * MAY statements are optional and are not catalogued.
 *
 * check: `auto` is tested by the suite; `manual` cannot be checked automatically;
 * `consumer` is a requirement on application code.
 */
export interface Requirement {
  readonly id: string
  readonly section: string
  readonly level: 'MUST' | 'SHOULD'
  readonly summary: string
  readonly check: 'auto' | 'manual' | 'consumer'
}

type Row = [slug: string, level: Requirement['level'], summary: string, check?: Requirement['check']]

const section = (number: string, rows: Row[]): Requirement[] =>
  rows.map(([slug, level, summary, check = 'auto']) => ({
    id: `FCS-${number}-${slug}`,
    section: number,
    level,
    summary,
    check,
  }))

export const requirements: readonly Requirement[] = [
  ...section('3', [
    ['six-positions', 'MUST', 'All six positions are supported through the position property'],
    ['position-pattern', 'MUST', 'Each position maps to its container placement'],
    ['invalid-position', 'MUST', 'An invalid position is rejected, or ignored in favour of the last valid value or center'],
    ['invalid-mobile-position', 'MUST', 'An invalid mobilePosition is treated as not given'],
  ]),

  ...section('4', [
    ['close-reasons', 'MUST', 'Each close request reports the reason that caused it'],
    ['default-close-on-success', 'MUST', 'closeOnSuccess defaults to true'],
    ['default-prevent-close', 'MUST', 'preventCloseWhenDirty defaults to false'],
    ['default-debounce', 'MUST', 'debounceMs defaults to 300'],
    ['default-footer-placement', 'MUST', 'footerPlacement defaults to insideForm'],
    ['default-lazy', 'MUST', 'lazy defaults to false, which permits rendering content before the first opening', 'manual'],
  ]),

  ...section('5', [
    ['mobile-position', 'MUST', 'mobilePosition configures the position on mobile viewports'],
    ['breakpoint-definition', 'MUST', 'A viewport is mobile strictly below the breakpoint, and desktop otherwise'],
    ['default-breakpoint', 'SHOULD', 'The default mobile breakpoint is 768px'],
    ['default-mapping', 'SHOULD', 'Without mobilePosition the effective position follows the default mapping'],
    ['mixed-positions', 'SHOULD', 'A mobilePosition mixing inline and positioned values falls back to the default mapping'],
    ['mixed-warning', 'SHOULD', 'Mixed positions warn during development', 'manual'],
    ['consumer-mixing', 'SHOULD', 'inline and positioned values are not mixed', 'consumer'],
  ]),

  ...section('6', [
    ['data-single', 'MUST', 'A name with one entry yields that value in the submit data'],
    ['data-array', 'MUST', 'A name with two or more entries yields an array in entry order'],
    ['data-absent', 'MUST', 'A name without entries has no key'],
    ['data-formdata', 'MUST', 'Submit data matches new FormData(form) without a submitter'],
    ['library-same-source', 'MUST', 'A form library source is also used for dirty tracking', 'manual'],
    ['undefined-success', 'MUST', 'An undefined or null result is treated as success'],
    ['unknown-result', 'MUST', 'Any other unrecognised result is treated as a thrown error'],
    ['error-without-errors', 'MUST', 'An error result without errors has empty errors'],
    ['success', 'MUST', 'success recaptures the baseline and closes only if closeOnSuccess'],
    ['error-stays-open', 'MUST', 'error keeps the container open and isDirty unchanged'],
    ['blocked-stays-open', 'MUST', 'blocked keeps the container open and isDirty unchanged'],
    ['exceptions', 'MUST', 'A throw or rejection becomes an error result with a global message'],
    ['no-raw-exception', 'SHOULD', 'The generic message does not expose raw exception text'],
    ['expose-result', 'MUST', 'The interpreted result is exposed as submitResult'],
    ['default-global-messages', 'MUST', 'Default notifications show every global message'],
    ['default-field-messages', 'MUST', 'Default notifications show every field message identified with its field'],
    ['default-blocked-reason', 'MUST', 'Default notifications show the blocked reason'],
    ['no-auto-retry', 'MUST', 'retry is never called by the implementation itself'],
    ['retry-affordance', 'MUST', 'Activating a retry affordance calls retry'],
    ['consumer-messages', 'MUST', 'A notifications slot presents every message as text', 'consumer'],
    ['consumer-announce', 'SHOULD', 'Assistive technologies are told about error and blocked results', 'consumer'],
    ['consumer-catch', 'SHOULD', 'Consumers catch their own exceptions', 'consumer'],
  ]),

  ...section('7', [
    ['expose-to-consumer', 'MUST', 'isSubmitting, isDirty and submitResult are exposed to the consumer'],
    ['state-in-slots', 'MUST', 'State is available to slot content and stays current'],
    ['submit-result-null', 'MUST', 'submitResult is null after opening and while submitting'],
    ['react-to-changes', 'SHOULD', 'The consumer can react to state changes', 'manual'],
    ['actions-consumer', 'MUST', 'resetDirtyBaseline and requestClose are exposed to the consumer'],
    ['actions-slots', 'MUST', 'resetDirtyBaseline and requestClose are exposed to slot content'],
    ['request-close-guarded', 'MUST', 'requestClose is subject to the close guards'],
    ['request-close-closed', 'MUST', 'requestClose has no effect while closing or closed'],
    ['standard-patterns', 'MUST', "State is exposed through the framework's standard patterns", 'manual'],
  ]),

  ...section('8', [
    ['controlled-visibility', 'MUST', 'The container does not change its own visibility'],
    ['never-open-true', 'MUST', 'onOpenChange(true) is never called'],
    ['consumer-close-unguarded', 'MUST', 'Setting open to false closes without evaluating guards'],
    ['success-unguarded', 'MUST', 'A successful submission closes without evaluating guards'],
    ['outside-reason', 'MUST', 'Outside interaction, if it requests closure, uses the reason outside'],
    ['inline-removal', 'MUST', 'A closed inline container is out of the flow and the accessibility tree'],
    ['initial-state', 'MUST', 'Mounting open runs the opening, and mounting fires no callback'],
    ['values-between-openings', 'MUST', 'Entered values do not carry into a later opening'],
    ['consumer-reset-values', 'SHOULD', 'Consumers reset the values they hold', 'consumer'],
    ['open-resets-state', 'MUST', 'Opening resets isSubmitting, isDirty and submitResult'],
    ['dirty-baseline', 'MUST', 'The dirty baseline is captured on opening'],
    ['consumer-composed-input', 'SHOULD', 'Custom controls dispatch a composed input event', 'consumer'],
    ['dirty-sync', 'MUST', 'isDirty updates synchronously on input and change'],
    ['dirty-reset', 'MUST', 'isDirty is updated after a reset has been applied, honouring cancellation'],
    ['dirty-by-value', 'MUST', 'Values are compared by value, files by their metadata'],
    ['library-api-changes', 'MUST', 'Changes through an implementation or form library API are observed', 'manual'],
    ['consumer-script-changes', 'SHOULD', 'Consumers use observable APIs to change values', 'consumer'],
    ['recapture-includes-pending', 'MUST', 'A success recapture includes pending consumer changes'],
    ['recapture-skipped', 'MUST', 'A deferred capture is skipped once the container has moved on', 'manual'],
    ['capture-before-input', 'SHOULD', 'A deferred capture runs before further user input', 'manual'],
    ['reset-baseline', 'MUST', 'resetDirtyBaseline takes effect in idle and confirmingClose'],
    ['reset-baseline-ignored', 'MUST', 'resetDirtyBaseline is ignored while submitting, closing and closed'],
    ['reset-includes-pending', 'MUST', 'resetDirtyBaseline includes pending consumer changes'],
    ['consumer-reset-after-load', 'SHOULD', 'Consumers call resetDirtyBaseline after loading values', 'consumer'],
    ['dirty-debounce', 'MUST', 'onDirtyChange fires after debounceMs and never repeats a value'],
    ['recapture-notifies', 'MUST', 'Recapture cancels a pending notification and reports false at once'],
    ['closing-cancels-notify', 'MUST', 'Closing cancels a pending notification'],
    ['dirty-notify-reopen', 'MUST', 'Opening reports false at once if true was last reported'],
    ['escape-handled', 'MUST', 'Escape while composing, repeating or handled by content is not a close request'],
    ['submit', 'MUST', 'Submit button, Enter and requestSubmit start one submission'],
    ['reject-dirty', 'MUST', 'preventCloseWhenDirty rejects close requests while dirty'],
    ['close-request', 'MUST', 'An unguarded close request calls onOpenChange(false, { reason })'],
    ['close-start', 'MUST', 'onCloseStart is asked with the reason before closing'],
    ['close-start-allow', 'MUST', 'Any answer other than false allows the close'],
    ['close-start-veto', 'MUST', 'false, a throw or a rejection keeps the container open'],
    ['stays-usable', 'MUST', 'The container stays open and usable until open becomes false'],
    ['close-complete', 'MUST', 'onCloseComplete is called once per completed exit'],
    ['native-submission', 'MUST', 'Native submission is cancelled in every state'],
    ['ignore-submit', 'MUST', 'Submit events are ignored while submitting, confirming or closing'],
    ['reject-close-busy', 'MUST', 'Close requests are rejected while submitting or confirming'],
    ['reject-dismissal', 'MUST', 'A rejected Escape or outside request leaves the container visible'],
    ['late-answer', 'MUST', 'An onCloseStart answer applies only to the call that started the current confirmation'],
    ['consumer-discard', 'MUST', 'A guarded container offers a keyboard-operable discard control', 'consumer'],
    ['consumer-settle', 'MUST', 'Every onSubmit promise settles', 'consumer'],
    ['edit-prevented', 'MUST', 'The user cannot change submit data while submitting'],
    ['edit-lock-neutral', 'MUST', 'Preventing edits changes neither the submit data nor isDirty'],
    ['edit-restored', 'MUST', 'Editing is possible again in idle'],
    ['edit-focus-inside', 'MUST', 'A positioned container keeps focus inside while submitting'],
    ['edit-focus-restore', 'SHOULD', 'Focus returns to the previously focused element after submitting'],
    ['tracking-current', 'MUST', 'Only the current submission changes state'],
    ['tracking-discarded', 'MUST', 'A submission discarded by reopening is ignored'],
    ['tracking-late', 'MUST', 'A late settlement only ends isSubmitting'],
    ['tracking-no-throw', 'MUST', 'A settlement never throws, even after unmount'],
  ]),

  ...section('8.1', [
    ['one-form', 'MUST', 'The container has exactly one form element'],
    ['region-order', 'MUST', 'Header precedes the form; content and notifications precede the footer'],
    ['notifications-after-content', 'SHOULD', 'Notifications are rendered after the content'],
    ['empty-slot', 'MUST', 'A provided slot that renders nothing shows no default'],
    ['form-id', 'MUST', 'The form has a document-unique id'],
    ['no-landmarks', 'MUST', 'Regions are not exposed as landmarks'],
    ['inline-form-landmark', 'MUST', 'The inline form is exposed as a labelled form landmark'],
    ['positioned-form-unnamed', 'MUST', 'The form inside a dialog has no accessible name'],
    ['non-landmark-elements', 'SHOULD', 'Regions are rendered as non-landmark elements', 'manual'],
    ['default-header', 'MUST', 'The default header has a heading with settable, non-empty text'],
    ['default-title', 'SHOULD', 'The default title text is "Form"'],
    ['consumer-title', 'SHOULD', 'The title describes the form', 'consumer'],
    ['title-heading', 'MUST', 'The title is a native heading, with no heading role elsewhere'],
    ['title-level', 'SHOULD', 'The default title is an h2'],
    ['title-id', 'MUST', 'The default title heading carries a unique titleId'],
    ['labelledby', 'MUST', 'The dialog, or inline form, is labelled by the title heading'],
    ['header-slot-title', 'MUST', 'A header slot receives titleId so its heading labels the container'],
    ['consumer-header-heading', 'MUST', 'A header slot renders exactly one heading with titleId', 'consumer'],
    ['consumer-close-control', 'SHOULD', "A header close control calls requestClose('close-button')", 'consumer'],
    ['status-present', 'MUST', 'The notifications region is present, even when empty, while open'],
    ['status-polite', 'MUST', 'The notifications region is a polite live region'],
    ['notifications-not-inert', 'SHOULD', 'The notifications region is not made inert while submitting'],
    ['consumer-controls-in-content', 'MUST', 'Controls that contribute submit data are in the content slot', 'consumer'],
    ['consumer-cancel', 'SHOULD', "A custom cancel button is type=button and calls requestClose('cancel')", 'consumer'],
    ['default-footer', 'MUST', 'The default footer has exactly two buttons'],
    ['submit-button', 'MUST', 'The default submit button submits the form'],
    ['cancel-button', 'MUST', 'The default cancel button is non-submitting and requests cancel'],
    ['button-text', 'SHOULD', 'The default button labels are "Save" and "Cancel"'],
    ['button-labels', 'MUST', 'Both default button labels are non-empty'],
    ['button-order', 'MUST', 'The visual order of the buttons matches DOM order'],
    ['footer-inside', 'MUST', 'insideForm places the footer inside the form'],
    ['footer-outside', 'MUST', 'outsideForm places the footer after the form, inside the container'],
    ['outside-submit-form', 'MUST', 'The default submit button outside the form references it'],
    ['consumer-footer-form', 'MUST', 'Custom submit buttons outside the form set form=formId', 'consumer'],
    ['aria-practices', 'SHOULD', 'Regions follow ARIA best practices'],
    ['regions-not-tabbable', 'MUST', 'Regions are not added to the tab sequence'],
    ['scroll-region-tabbable', 'SHOULD', 'A scrolling region without focusable content takes tabindex=0'],
    ['focus-inside', 'MUST', 'Opening a positioned container moves focus inside it'],
    ['focus-autofocus', 'SHOULD', 'An autofocus element receives focus on opening'],
    ['focus-first', 'SHOULD', 'Otherwise the first focusable content element receives focus'],
    ['focus-container', 'MUST', 'With no focusable target the container itself is focused'],
    ['focus-return', 'SHOULD', 'Closing returns focus to the opener'],
  ]),

  ...section('9', [
    ['lazy', 'SHOULD', 'lazy defers rendering content until the first opening'],
    ['debounce-not-isdirty', 'MUST', 'debounceMs does not delay isDirty'],
  ]),

  ...section('10', [
    ['center-modal', 'MUST', 'center is modal, with trapped focus and an inert background'],
    ['overlay-modal', 'MUST', 'An overlay edge container has modal dialog semantics'],
    ['non-blocking', 'MUST', 'A non-blocking edge container is a non-modal dialog without a focus trap'],
    ['escape-closes', 'MUST', 'Escape requests closure of a positioned container'],
    ['dialog-role', 'MUST', 'Positioned containers have a dialog role'],
    ['inline-practices', 'SHOULD', 'Inline containers follow form accessibility practices', 'manual'],
    ['state-machine', 'MUST', 'The state machine applies identically to all positions'],
  ]),

  ...section('10.1', [
    ['inline-embedded', 'MUST', 'inline is embedded in the flow without a focus trap'],
    ['responsive-transition', 'MUST', 'The position changes when the viewport crosses the breakpoint'],
    ['responsive-preserve', 'MUST', 'Values and state survive a responsive position change'],
    ['responsive-no-callbacks', 'MUST', 'A responsive change fires no callback'],
    ['responsive-focus', 'MUST', 'Focus stays inside across a responsive change'],
    ['position-change', 'MUST', 'A consumer position change while open preserves values, state and focus'],
    ['framework-conventions', 'SHOULD', 'The implementation follows framework conventions', 'manual'],
  ]),

  ...section('11', [
    ['content-slot', 'MUST', 'The content slot renders inside the form'],
    ['optional-slots', 'MUST', 'Supplied header, notifications and footer slots replace the defaults'],
    ['footer-form-id', 'MUST', 'formId is provided to the footer slot'],
    ['header-title-id', 'MUST', 'titleId is provided to the header slot'],
    ['common-data', 'MUST', 'Every slot receives the state and actions'],
  ]),
]
