---
name: preview-consequences
description: Show what an action will change before it happens. Press and hold a button and the real page previews the result (items that disappear, totals that change, people affected), release to cancel, slide to confirm. For React, Angular and Django REST. Use instead of an "Are you sure?" dialog, for delete, archive, cancel, price change, reschedule or access removal, or when someone asks for a dry run, an impact preview, or to see the consequences first.
metadata:
  author: Hadhami Gharbi
---

# Presage

Hold a button: the real page shows what is about to change. Release, and nothing happened. Slide, and it is done.

The component is ready in `assets/`. Copy it, do not rewrite it.

## When to use it

Yes: an action that touches **more than what is on screen** (deleting a tenant and their receipts, changing a price, removing access, cancelling an order, moving a meeting).

No, and say so: an action with no hidden consequence, an action done dozens of times a day, or an effect you cannot work out (a third-party payment, an external call). A wrong preview is worse than a dialog.

## 1. Find the consequences

Before writing code, list what the action **really** touches: `on_delete`, signals, `perform_destroy`, triggers, totals on the page, emails and tasks sent. Show that list to the person. The preview must not claim anything you did not find in the code.

## 2. Work out the next state without saving

**Everything is already in the page**: a pure function that returns the new state.

**The server is needed, with Django REST**: copy `assets/django/presage.py` into the app.

```python
class TenantViewSet(ForeseeDestroyMixin, ModelViewSet):
    def foresee_state(self):  # everything the page shows that the deletion can touch
        return {"tenants": TenantSerializer(self.get_queryset(), many=True).data, "total": total_rent(self.request.user)}
```

- `POST /tenants/3/foresee-destroy/` returns `{ after, seen }`. The deletion runs in a transaction, is read, then rolled back. It requires the same permissions as the real deletion.
- To confirm: `DELETE /tenants/3/` with the header `X-Presage-Seen: <seen>`. If the data moved in between, the server answers 409: reload the page and tell the person.
- For any other action, use `foresee(act, read)` the same way.
- `foresee_state` returns only data this person is allowed to see.

**A transaction only undoes the database.** An email, a deleted file, a payment or a Celery task started directly during the action would really happen. Look for them in the action, the signals and `save()`. Move them into `transaction.on_commit(...)`, which does not run on rollback. If that is not possible, do not use `foresee`: work out the next state separately.

**Another backend**: same contract, a route that computes without saving and checks the same permissions.

## 3. Wire up the page

It needs **React 18+** or **Angular 18+**. In a `presage/` folder of the project, copy `assets/core/` and either `assets/react/` or `assets/angular/`, side by side. There is no dependency to install.

The view is drawn twice: now (`next` is `null`) and next (`next` holds the computed state). Keep the items that leave in the list and mark them with `gone`, so people see them go.

### React

```tsx
import { useState } from 'react';
import { Presage, HoldToSee, gone, changed } from './presage/react';

interface Tenant { id: number; name: string; rent: number }
interface Rents { tenants: Tenant[]; total: number }

export function RentList({ initial, foresee, remove }: { initial: Rents; foresee: (id: number) => Promise<Rents>; remove: (id: number) => Promise<void> }) {
  const [rents, setRents] = useState(initial);
  const [error, setError] = useState('');
  return (
    <>
      <Presage value={rents}>
        {(now, next) => (
          <section className={next ? 'card card--next' : 'card'}>
            <p data-presage={changed(now.total, next?.total)}>€{(next ?? now).total}</p>
            {now.tenants.map((t) => (
              <div key={t.id} data-presage={gone(t, next?.tenants)}>
                {t.name}
                <HoldToSee<Rents>
                  simulate={() => foresee(t.id)}
                  confirm={async (after) => { await remove(t.id); setRents(after); }}
                  describe={(after) => `${t.name} will be deleted. Total: €${after.total}.`}
                  confirmLabel="Delete"
                  onError={() => setError('The deletion failed. Try again.')}
                >Delete {t.name}</HoldToSee>
              </div>
            ))}
          </section>
        )}
      </Presage>
      <p role="alert">{error}</p>
    </>
  );
}
```

### Angular

```ts
import { Component, input, linkedSignal, signal } from '@angular/core';
import { PresageComponent, HoldToSeeComponent, gone, changed } from './presage/angular';

interface Tenant { id: number; name: string; rent: number }
interface Rents { tenants: Tenant[]; total: number }

@Component({
  selector: 'app-rent-list',
  imports: [PresageComponent, HoldToSeeComponent],
  template: `
    <app-presage [value]="rents()">
      <ng-template let-now let-next="next">
        <section class="card" [class.card--next]="next">
          <p [attr.data-presage]="changed(now.total, next?.total)">€{{ (next ?? now).total }}</p>
          @for (t of now.tenants; track t.id) {
            <div [attr.data-presage]="gone(t, next?.tenants)">
              {{ t.name }}
              <app-hold-to-see confirmLabel="Delete" [simulate]="simulate(t)" [confirm]="confirm(t)" [describe]="describe(t)" [failed]="failed">Delete {{ t.name }}</app-hold-to-see>
            </div>
          }
        </section>
      </ng-template>
    </app-presage>
    <p role="alert">{{ error() }}</p>
  `,
})
export class RentListComponent {
  readonly initial = input.required<Rents>();
  readonly foresee = input.required<(id: number) => Promise<Rents>>();
  readonly remove = input.required<(id: number) => Promise<void>>();
  readonly rents = linkedSignal(() => this.initial());
  readonly error = signal('');
  readonly gone = gone;
  readonly changed = changed;
  readonly simulate = (t: Tenant) => () => this.foresee()(t.id);
  readonly confirm = (t: Tenant) => async (after: Rents) => { await this.remove()(t.id); this.rents.set(after); };
  readonly describe = (t: Tenant) => (after: Rents) => `${t.name} will be deleted. Total: €${after.total}.`;
  readonly failed = () => this.error.set('The deletion failed. Try again.');
}
```

With Angular 18, add `standalone: true` to the component and replace `linkedSignal` (Angular 19+) with a `signal`. With `HttpClient`, go through `firstValueFrom`.

## Options

| React | Angular | Role |
|---|---|---|
| `simulate` | `[simulate]` | works out the next state. Saves nothing |
| `confirm(after)` | `[confirm]` | does the action, then updates the page. Return the promise |
| `describe(after)` | `[describe]` | the sentence read by screen readers. **Always provide it** |
| `onError` | `[failed]` | preview or action failed: show a message |
| `confirmLabel` | `confirmLabel` | text of the track, the verb of the action |
| `className` | `buttonClass` | the button's style: reuse the project's own |

Colours, as CSS variables on a parent: `--presage-next` (background of the next state), `--presage-ring`, `--presage-track`, `--presage-radius`, `--presage-gone`, `--presage-changed`. `data-presage="new"` marks an item that appears.

## Rules

- The next state has an **opaque background, different** from the present, or people cannot tell what is real. Say it in words too ("If you do this"), not only with colour.
- The view only draws: no `id`, no request, no half-filled form inside, since it exists twice.
- Leave room to the right of the button: the track needs at least 90 px.
- Once, near the first button, add: "Hold to see, slide to confirm". People do not know the gesture.
- Write the labels in the language of the app.
- `confirm` calls the real server, which checks permissions again. The preview is never an authorisation.
- Keep one more step for what is serious and cannot be undone (closing an account, wiping a database).

Already handled, add nothing: mouse, touch, single click (the preview stays open and the track becomes a button), keyboard (Enter, Tab then Enter, arrows, Escape), `prefers-reduced-motion`, slow answers, and no way to confirm before the preview is on screen.

## Check

1. Run the project's type check, build and tests.
2. On the server, write a test: after the preview, the number of rows is the same and no email was sent.
3. If you have a browser: hold then release (nothing changes), slide (the action runs once), then again with the keyboard.
4. Say what you tested, and what you could not test.
