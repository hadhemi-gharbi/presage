'use client';

import { createContext, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Foresight, type Hold } from '../core/presage';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the context carries any app's state type
const Context = createContext<Foresight<any> | null>(null);

export interface PresageProps<T> {
  /** The data shown right now. */
  value: T;
  /** Draws the view. `next` is null for now, and the simulated data in the preview. */
  children: (now: T, next: T | null) => ReactNode;
  className?: string;
}

export function Presage<T>({ value, children, className }: PresageProps<T>) {
  const [foresight] = useState(() => new Foresight<T>());
  const [next, setNext] = useState<{ value: T } | null>(null);
  const zone = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => foresight.mount({ zone: zone.current!, next: layer.current!, show: setNext }), [foresight]);
  return (
    <Context.Provider value={foresight}>
      <div ref={zone} className={`presage ${className ?? ''}`}>
        <div>{children(value, null)}</div>
        <div ref={(el) => { layer.current = el; if (el) el.inert = true; }} className="presage-next" aria-hidden="true">{next && children(value, next.value)}</div>
      </div>
    </Context.Provider>
  );
}

export interface HoldToSeeProps<T> extends Hold<T>, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onError'> {
  /** Text of the track that appears behind the button. */
  confirmLabel?: string;
}

export function HoldToSee<T>({ simulate, confirm, describe, onError, confirmLabel = 'Confirm', children, ...button }: HoldToSeeProps<T>) {
  const foresight = useContext(Context) as Foresight<T> | null;
  const box = useRef<HTMLSpanElement>(null);
  const latest = useRef<Hold<T>>({ simulate, confirm, describe, onError });
  useEffect(() => { latest.current = { simulate, confirm, describe, onError }; });
  useEffect(() => foresight?.attach(box.current!, () => latest.current), [foresight]);
  return (
    <span ref={box} className="presage-hold">
      <button type="button" {...button}>{children}</button>
      <button type="button" className="presage-go">{confirmLabel} <span aria-hidden="true">›››</span></button>
    </span>
  );
}
