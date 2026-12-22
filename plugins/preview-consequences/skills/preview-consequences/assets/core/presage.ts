/** Presage: the same view is drawn twice, now and next. Holding a button opens "next" in a circle under the finger. */

export interface Hold<T> {
  /** Works out the next state. Must not save anything. */
  simulate: () => T | Promise<T>;
  /** Really does it. Runs only after the preview was shown. */
  confirm: (next: T) => unknown;
  /** One sentence for screen readers: what will change. */
  describe?: (next: T) => string;
  onError?: (error: unknown) => void;
}

export interface Layers<T> {
  zone: HTMLElement;
  next: HTMLElement;
  /** Draws the "next" layer, or empties it with null. */
  show: (next: { value: T } | null) => void;
}

type Phase = 'idle' | 'loading' | 'shown' | 'confirming';

const TAP = 260; // ms: under this, a press is a tap and the preview stays open
const CSS = `
.presage { position: relative; isolation: isolate; }
.presage-next { position: absolute; inset: 0; z-index: 2; overflow: hidden; clip-path: circle(0 at 0 0); pointer-events: none; background: var(--presage-next, #ffe9b8); }
.presage-ring { position: absolute; z-index: 2; left: 0; top: 0; box-sizing: border-box; border: 4px solid var(--presage-ring, #fff); border-radius: 50%; pointer-events: none; opacity: 0; }
.presage-say { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.presage-hold { position: relative; display: flex; width: 100%; max-width: 100%; }
.presage-hold[data-open] { z-index: 3; }
.presage-hold > button:first-of-type { position: relative; z-index: 1; flex: none; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.presage-go { position: absolute; inset: 0; display: flex; align-items: center; justify-content: flex-end; gap: 10px; padding: 0 16px; border: 0; border-radius: var(--presage-radius, 999px); background: var(--presage-track, #fff); color: inherit; font: inherit; cursor: pointer; visibility: hidden; opacity: 0; transition: opacity .18s; }
.presage-hold[data-open] .presage-go { visibility: visible; opacity: 1; }
.presage-next .presage-hold { visibility: hidden; }
.presage-next [data-presage=gone] { color: var(--presage-gone, #a3122f); text-decoration: line-through; opacity: .75; animation: presage-gone .5s .25s both; }
.presage-next [data-presage=new] { animation: presage-new .5s .25s cubic-bezier(.16, 1, .3, 1) both; }
.presage-next [data-presage=changed] { color: var(--presage-changed, inherit); font-weight: 700; animation: presage-new .5s .25s cubic-bezier(.16, 1, .3, 1) both; }
@keyframes presage-gone { 40% { transform: translateX(-8px); } }
@keyframes presage-new { from { transform: translateY(-10px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .presage-next [data-presage] { animation: none; } .presage-go { transition: none; } }
`;

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const frame = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));

/** "gone" when an item is missing from the next list. Use it on data-presage. */
export const gone = <I extends { id: unknown }>(item: I, next: readonly I[] | null | undefined): 'gone' | null =>
  next && !next.some((n) => n.id === item.id) ? 'gone' : null;

/** "changed" when a value will be different. Use it on data-presage. */
export const changed = (now: unknown, next: unknown): 'changed' | null => (next !== undefined && next !== null && next !== now ? 'changed' : null);

export class Foresight<T> {
  private layers?: Layers<T>;
  private ring?: HTMLElement;
  private say?: HTMLElement;
  private phase: Phase = 'idle';
  private run = 0;
  private r = 0;
  private want = 0;
  private slide = 0;
  private loop = 0;
  private last = 0;
  private at = { x: 0, y: 0, max: 1 };
  private box?: HTMLElement;
  private hold?: Hold<T>;
  private next?: { value: T };
  private drag: { x: number; time: number; moved: number; wasOpen: boolean } | null = null;

  mount(layers: Layers<T>): () => void {
    this.layers = layers;
    const doc = layers.zone.ownerDocument;
    if (!doc.getElementById('presage-css')) { const s = doc.createElement('style'); s.id = 'presage-css'; s.textContent = CSS; doc.head.append(s); }
    this.ring = doc.createElement('div'); this.ring.className = 'presage-ring'; this.ring.setAttribute('aria-hidden', 'true');
    this.say = doc.createElement('p'); this.say.className = 'presage-say'; this.say.setAttribute('role', 'status');
    layers.zone.append(this.ring, this.say);
    const outside = (e: Event): void => { if (this.box && !this.box.contains(e.target as Node)) this.close(); };
    const key = (e: KeyboardEvent): void => { if (e.key === 'Escape') this.close(); };
    const close = (): void => this.close();
    doc.addEventListener('pointerdown', outside); doc.addEventListener('keydown', key); addEventListener('resize', close); addEventListener('blur', close);
    return () => {
      doc.removeEventListener('pointerdown', outside); doc.removeEventListener('keydown', key); removeEventListener('resize', close); removeEventListener('blur', close);
      this.run++; cancelAnimationFrame(this.loop); this.loop = 0; this.ring?.remove(); this.say?.remove(); this.layers = undefined;
    };
  }

  /** Wires one button. `box` holds the button and, behind it, the .presage-go track. */
  attach(box: HTMLElement, hold: () => Hold<T>): () => void {
    const button = box.querySelector<HTMLButtonElement>('button:not(.presage-go)')!, go = box.querySelector<HTMLButtonElement>('.presage-go')!;
    const track = (): number => Math.max(1, box.clientWidth - button.offsetWidth);
    const down = (e: PointerEvent): void => {
      if (e.button || button.disabled || this.phase === 'confirming') return;
      const wasOpen = this.box === box && this.want === 1;
      button.setPointerCapture(e.pointerId);
      this.drag = { x: e.clientX, time: performance.now(), moved: 0, wasOpen };
      if (!wasOpen) void this.open(box, hold(), e.clientX, e.clientY);
    };
    const move = (e: PointerEvent): void => {
      if (!this.drag || this.box !== box) return;
      const dx = e.clientX - this.drag.x; this.drag.moved = Math.max(this.drag.moved, Math.abs(dx));
      this.slideTo(dx / track(), track());
    };
    const up = (): void => {
      const d = this.drag; this.drag = null;
      if (!d || this.box !== box || this.phase === 'confirming') return;
      const tap = performance.now() - d.time < TAP && d.moved < 6;
      if (tap && !d.wasOpen) return; // a tap keeps the preview open, with the track as a real button
      this.close();
    };
    const cancel = (): void => { if (this.drag) { this.drag = null; this.close(); } };
    const click = (e: MouseEvent): void => { // keyboard and assistive tech: no pointer before the click
      if (e.detail !== 0 || this.phase === 'confirming') return;
      if (this.box === box && this.want) this.close(); else { const q = button.getBoundingClientRect(); void this.open(box, hold(), q.x + q.width / 2, q.y + q.height / 2); }
    };
    const key = (e: KeyboardEvent): void => {
      if (this.box !== box || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault(); this.slideTo(this.slide + (e.key === 'ArrowRight' ? 0.34 : -0.34), track());
    };
    const yes = (): void => { if (this.box === box) void this.confirm(); };
    const menu = (e: Event): void => e.preventDefault();
    button.addEventListener('pointerdown', down); button.addEventListener('pointermove', move); button.addEventListener('pointerup', up); button.addEventListener('pointercancel', cancel);
    button.addEventListener('click', click); button.addEventListener('keydown', key); button.addEventListener('contextmenu', menu); go.addEventListener('click', yes);
    return () => {
      button.removeEventListener('pointerdown', down); button.removeEventListener('pointermove', move); button.removeEventListener('pointerup', up); button.removeEventListener('pointercancel', cancel);
      button.removeEventListener('click', click); button.removeEventListener('keydown', key); button.removeEventListener('contextmenu', menu); go.removeEventListener('click', yes);
      if (this.box === box && this.phase !== 'confirming') this.reset();
    };
  }

  private async open(box: HTMLElement, hold: Hold<T>, x: number, y: number): Promise<void> {
    if (!this.layers) return;
    this.reset();
    const run = ++this.run, zone = this.layers.zone.getBoundingClientRect();
    x -= zone.x; y -= zone.y;
    this.at = { x, y, max: Math.hypot(Math.max(x, zone.width - x), Math.max(y, zone.height - y)) + 6 };
    this.box = box; this.hold = hold; this.phase = 'loading'; this.want = 1;
    box.setAttribute('aria-busy', 'true');
    this.start();
    try {
      const value = await hold.simulate();
      if (run !== this.run || !this.layers) return; // released, or another button, in the meantime
      this.next = { value };
      this.layers.show(this.next);
      await frame(); await frame();
      if (run !== this.run) return;
      this.phase = 'shown'; box.removeAttribute('aria-busy'); box.dataset['open'] = '';
      if (hold.describe && this.say) this.say.textContent = hold.describe(value);
      this.start();
    } catch (error) {
      if (run === this.run) { this.reset(); hold.onError?.(error); }
    }
  }

  /** Nothing can be confirmed before the preview is on screen. */
  private slideTo(c: number, track: number): void {
    if (this.phase !== 'shown' || !this.box) return;
    this.slide = clamp(c);
    this.box.querySelector<HTMLElement>('button:not(.presage-go)')!.style.transform = `translateX(${this.slide * track}px)`;
    if (this.slide >= 0.97) void this.confirm();
  }

  private async confirm(): Promise<void> {
    if (this.phase !== 'shown' || !this.next || !this.hold || !this.layers) return;
    this.phase = 'confirming'; this.drag = null; this.r = 1; this.paint();
    const { next, hold, box, layers } = this;
    box?.setAttribute('aria-busy', 'true');
    try {
      await hold.confirm(next.value);
      await frame(); await frame();
      if (box?.isConnected) this.settle(box);
      const lost = !layers.zone.ownerDocument.activeElement || layers.zone.ownerDocument.activeElement === layers.zone.ownerDocument.body;
      if (lost) { layers.zone.tabIndex = -1; layers.zone.focus({ preventScroll: true }); }
      if (!this.still()) await layers.next.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' }).finished.catch(() => undefined);
      this.reset();
    } catch (error) {
      if (box) this.settle(box);
      this.phase = 'shown'; this.close(); hold.onError?.(error);
    }
  }

  close(): void {
    if (this.phase === 'idle' || this.phase === 'confirming') return;
    if (this.phase === 'loading') { this.reset(); return; }
    if (this.box) this.settle(this.box);
    if (this.say) this.say.textContent = '';
    this.want = 0; this.start();
  }

  private settle(box: HTMLElement): void {
    const button = box.querySelector<HTMLElement>('button:not(.presage-go)'), from = button?.style.transform;
    delete box.dataset['open']; box.removeAttribute('aria-busy'); this.slide = 0;
    if (button) { button.style.transform = ''; if (from && !this.still()) button.animate([{ transform: from }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.23, 1, .32, 1)' }); }
  }

  private reset(): void {
    this.run++; cancelAnimationFrame(this.loop); this.loop = 0;
    if (this.box) this.settle(this.box);
    this.phase = 'idle'; this.r = 0; this.want = 0; this.box = undefined; this.hold = undefined; this.next = undefined;
    if (this.say) this.say.textContent = '';
    this.paint(); this.layers?.show(null);
  }

  private still(): boolean { return matchMedia('(prefers-reduced-motion: reduce)').matches; }
  private start(): void { if (!this.loop) { this.last = performance.now(); this.loop = requestAnimationFrame(this.tick); } }

  private readonly tick = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, now - this.last) / 1000); this.last = now; this.loop = 0;
    if (this.phase === 'idle' || this.phase === 'confirming') return;
    if (this.phase === 'loading') { this.wait(now); this.loop = requestAnimationFrame(this.tick); return; }
    this.r = this.still() ? this.want : clamp(this.r + (this.want ? 1 : -1) * dt * (this.want ? 0.4 + this.r * 2.2 : 0.8 + this.r * 2.8));
    this.paint();
    if (this.r === 0 && !this.want) { this.reset(); return; }
    if (this.r !== this.want) this.loop = requestAnimationFrame(this.tick);
  };

  /** While the server answers, a small ring breathes under the finger. */
  private wait(now: number): void { this.circle(this.still() ? 26 : 26 + Math.sin(now / 140) * 5, 1); }
  private paint(): void {
    const { x, y, max } = this.at, R = this.r * max;
    if (this.layers) this.layers.next.style.clipPath = `circle(${R}px at ${x}px ${y}px)`;
    this.circle(R, this.r > 0 && this.r < 1 ? 1 : 0);
  }
  private circle(R: number, opacity: number): void {
    if (!this.ring) return;
    Object.assign(this.ring.style, { width: `${2 * R}px`, height: `${2 * R}px`, transform: `translate(${this.at.x - R}px, ${this.at.y - R}px)`, opacity: String(opacity) });
  }
}
