import { html } from 'lit'
import { OUTCOME_LABELS, type FakeServer, type Outcome } from './fake-server.ts'

/** "Server will: …", bound to a fake server. Unnamed, so it is never part of the form's data. */
export const outcomeSelect = (server: FakeServer, outcomes: Outcome[] = Object.keys(OUTCOME_LABELS) as Outcome[]) =>
  html`<label class="header-select">
    Server will:
    <select
      data-outcome
      @change=${(e: Event) => {
        server.outcome = (e.target as HTMLSelectElement).value as Outcome
      }}
    >
      ${outcomes.map((o) => html`<option value=${o} ?selected=${server.outcome === o}>${OUTCOME_LABELS[o]}</option>`)}
    </select>
  </label>`
