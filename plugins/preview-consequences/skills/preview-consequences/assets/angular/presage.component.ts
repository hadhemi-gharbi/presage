import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, PLATFORM_ID, TemplateRef, afterNextRender, computed, contentChild, inject, input, signal, viewChild } from '@angular/core';
import { Foresight, type Hold } from '../core/presage';

/** Draws its template with the data of now, and a second time with the simulated data during the preview. */
@Component({
  selector: 'app-presage',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #zone class="presage">
      <div><ng-container [ngTemplateOutlet]="view()" [ngTemplateOutletContext]="now()" /></div>
      <div #layer class="presage-next" aria-hidden="true" inert>
        @if (next()) { <ng-container [ngTemplateOutlet]="view()" [ngTemplateOutletContext]="then()" /> }
      </div>
    </div>`,
  styles: `:host { display: block; }`,
})
export class PresageComponent<T> {
  /** The data shown right now. In the template: let-now, and let-next="next" (null outside the preview). */
  readonly value = input.required<T>();
  readonly foresight = new Foresight<T>();
  protected readonly view = contentChild.required(TemplateRef);
  protected readonly next = signal<{ value: T } | null>(null);
  protected readonly now = computed(() => ({ $implicit: this.value(), next: null }));
  protected readonly then = computed(() => ({ $implicit: this.value(), next: this.next()?.value ?? null }));
  private readonly zone = viewChild.required<ElementRef<HTMLElement>>('zone');
  private readonly layer = viewChild.required<ElementRef<HTMLElement>>('layer');

  constructor() {
    const ng = inject(NgZone), destroy = inject(DestroyRef);
    afterNextRender(() => {
      const unmount = ng.runOutsideAngular(() => this.foresight.mount({ zone: this.zone().nativeElement, next: this.layer().nativeElement, show: (n) => ng.run(() => this.next.set(n)) }));
      destroy.onDestroy(unmount);
    });
  }
}

/** A button that shows what it will change while it is held. Place it inside <app-presage>. */
@Component({
  selector: 'app-hold-to-see',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'presage-hold' },
  template: `
    <button type="button" [class]="buttonClass()" [disabled]="disabled()"><ng-content /></button>
    <button type="button" class="presage-go">{{ confirmLabel() }} <span aria-hidden="true">›››</span></button>`,
})
export class HoldToSeeComponent<T> {
  /** Works out the next state. Must not save anything. */
  readonly simulate = input.required<Hold<T>['simulate']>();
  /** Really does it. Return the promise so the preview waits for the server. */
  readonly confirm = input.required<Hold<T>['confirm']>();
  readonly describe = input<Hold<T>['describe']>();
  readonly failed = input<Hold<T>['onError']>();
  readonly confirmLabel = input('Confirm');
  readonly buttonClass = input('');
  readonly disabled = input(false);

  constructor() {
    const ng = inject(NgZone), destroy = inject(DestroyRef), host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const parent = inject<PresageComponent<T>>(PresageComponent);
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    afterNextRender(() => {
      const detach = ng.runOutsideAngular(() => parent.foresight.attach(host, () => ({
        simulate: () => ng.run(() => this.simulate()()),
        confirm: (next) => ng.run(() => this.confirm()(next)),
        describe: this.describe(),
        onError: (e) => ng.run(() => this.failed()?.(e)),
      })));
      destroy.onDestroy(detach);
    });
  }
}
