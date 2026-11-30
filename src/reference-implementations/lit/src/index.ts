import { FcsFormContainer } from './form-container.js'

export * from './types.js'
export { FcsFormContainer }

if (!customElements.get('fcs-form-container')) {
  customElements.define('fcs-form-container', FcsFormContainer)
}

declare global {
  interface HTMLElementTagNameMap {
    'fcs-form-container': FcsFormContainer
  }
}
