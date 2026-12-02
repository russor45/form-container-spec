/** The conformance adapter: an ordinary Angular application using the container's public API. */
import {
  ApplicationRef,
  Component,
  createComponent,
  provideZonelessChangeDetection,
  signal,
  viewChild,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type {
  Adapter,
  CloseReason,
  MountOptions,
  Mounted,
  SpecProps,
  Slots,
} from '@form-container-protocol/conformance'
import { FCS_SLOTS, FcsFormContainer } from '../../src/public-api'
import { NodesDirective } from './node-renderer'

@Component({
  selector: 'conformance-consumer',
  imports: [FcsFormContainer, FCS_SLOTS, NodesDirective],
  template: `
    @let p = props();
    <fcs-form-container
      #container
      [position]="p.position"
      [open]="p.open"
      [title]="p.title"
      [formKey]="p.formKey"
      [mobilePosition]="p.mobilePosition"
      [footerPlacement]="p.footerPlacement"
      [closeOnSuccess]="p.closeOnSuccess"
      [preventCloseWhenDirty]="p.preventCloseWhenDirty"
      [dirtyInactivityMs]="p.dirtyInactivityMs"
      [lazy]="p.lazy"
      [debounceMs]="p.debounceMs"
      [submitHandler]="p.onSubmit"
      [closeStartHandler]="p.onCloseStart"
      [dirtyInactivityHandler]="p.onDirtyInactivity"
      (closeRequest)="reason = $event.reason"
      (openChange)="openChanged($event)"
      (dirtyChange)="dirtyChanged($event)"
      (closeComplete)="closeCompleted()"
    >
      <ng-template fcsContent let-data>
        <ng-container *fcsNodes="slots().content; data: data; version: version()" />
      </ng-template>
      @if (slots().header; as render) {
        <ng-template fcsHeader let-data>
          <ng-container *fcsNodes="render; data: data; version: version()" />
        </ng-template>
      }
      @if (slots().footer; as render) {
        <ng-template fcsFooter let-data>
          <ng-container *fcsNodes="render; data: data; version: version()" />
        </ng-template>
      }
      @if (slots().notifications; as render) {
        <ng-template fcsNotifications let-data>
          <ng-container *fcsNodes="render; data: data; version: version()" />
        </ng-template>
      }
    </fcs-form-container>
  `,
})
class Consumer {
  readonly props = signal<SpecProps>(undefined as unknown as SpecProps)
  readonly slots = signal<Slots>(undefined as unknown as Slots)
  readonly version = signal(0)
  readonly container = viewChild.required<FcsFormContainer>('container')
  /** From `closeRequest`, which the container emits just before `openChange`. */
  reason: CloseReason = 'cancel'

  openChanged(open: boolean): void {
    this.props().onOpenChange(open, { reason: this.reason })
  }

  dirtyChanged(isDirty: boolean): void {
    this.props().onDirtyChange?.(isDirty)
  }

  closeCompleted(): void {
    this.props().onCloseComplete?.()
  }
}

async function mount({ host, props, slots }: MountOptions): Promise<Mounted> {
  const app: ApplicationRef = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const element = document.createElement('div')
  host.append(element)
  const ref = createComponent(Consumer, { environmentInjector: app.injector, hostElement: element })
  ref.instance.props.set(props)
  ref.instance.slots.set(slots)
  app.attachView(ref.hostView)
  await app.whenStable()
  const consumer = ref.instance
  const container = consumer.container()

  return {
    update(changes) {
      consumer.props.update((current) => ({ ...current, ...changes }))
      consumer.version.update((version) => version + 1)
      return app.whenStable()
    },
    state: () => ({
      isDirty: container.isDirty(),
      isSubmitting: container.isSubmitting(),
      submitResult: container.submitResult(),
    }),
    actions: {
      resetDirtyBaseline: () => container.resetDirtyBaseline(),
      requestClose: (reason) => container.requestClose(reason),
      retry: () => container.retry(),
      restart: () => container.restart(),
    },
    flush: () => app.whenStable(),
    async unmount() {
      app.destroy()
      element.remove()
    },
  }
}

export const adapter: Adapter = {
  name: 'Angular',
  capabilities: {
    defaultLabels: { submit: 'Save', cancel: 'Cancel' },
    renderingMode: () => 'overlay',
    outsideInteractionCloses: true,
    mobileBreakpoint: 768,
    retryLabel: 'Try again',
    locateRegion: (container, name) => container.querySelector(`.fcs-${name}`),
  },
  mount,
}
