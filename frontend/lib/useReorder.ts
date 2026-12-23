import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';

interface Drag {
  from: number;
  to: number;
  /** How far the held row has moved, scrolling included. */
  dy: number;
  /** Space the held row takes up, gap included. */
  size: number;
}

const GAP = 8;
/** Keep clear of the sticky header and the save bar when scrolling at the edges. */
const EDGE = 150;

/**
 * Drag to reorder with a mouse, finger or pen. Rows only slide while held; the
 * list itself changes once, on release. Arrow keys work on the handle too.
 */
export function useReorder(count: number, move: (from: number, to: number) => void) {
  const rows = useRef<(HTMLElement | null)[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const latestMove = useRef(move);
  latestMove.current = move;

  useEffect(() => () => stop.current?.(), []);

  const start = (from: number) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || stop.current) return;
    e.preventDefault();
    const id = e.pointerId;
    const startY = e.clientY;
    const startScroll = window.scrollY;
    // Where every row's middle was when the drag began, in page coordinates.
    const boxes = rows.current.slice(0, count).map((el) => el!.getBoundingClientRect());
    const mids = boxes.map((b) => b.top + b.height / 2 + startScroll);
    const size = boxes[from].height + GAP;
    let y = startY;
    let to = from;
    let raf = 0;

    const update = () => {
      const at = y + window.scrollY;
      to = from;
      while (to < count - 1 && at > mids[to + 1]) to++;
      while (to > 0 && at < mids[to - 1]) to--;
      setDrag({ from, to, dy: at - startY - startScroll, size });
    };
    const scroll = () => {
      const by = y < EDGE ? -8 : y > window.innerHeight - EDGE ? 8 : 0;
      const before = window.scrollY;
      if (by) window.scrollBy(0, by);
      if (window.scrollY !== before) update();
      raf = requestAnimationFrame(scroll);
    };
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      y = ev.clientY;
      update();
    };
    const end = (drop: boolean) => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      stop.current = null;
      setDrag(null);
      if (drop && to !== from) latestMove.current(from, to);
    };
    const onUp = (ev: PointerEvent) => ev.pointerId === id && end(true);
    const onCancel = (ev: PointerEvent) => ev.pointerId === id && end(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    stop.current = () => end(false);
    raf = requestAnimationFrame(scroll);
    update();
  };

  const style = (i: number): CSSProperties | undefined => {
    if (!drag) return undefined;
    if (i === drag.from) return { transform: `translateY(${drag.dy}px)`, position: 'relative', zIndex: 10 };
    const by = i > drag.from && i <= drag.to ? -drag.size : i < drag.from && i >= drag.to ? drag.size : 0;
    return { transform: `translateY(${by}px)`, transition: 'transform 180ms ease-out' };
  };

  return {
    held: drag?.from ?? null,
    row: (i: number) => ({
      ref: (el: HTMLElement | null) => {
        rows.current[i] = el;
      },
      style: style(i),
    }),
    handle: (i: number) => ({
      onPointerDown: start(i),
      onKeyDown: (e: KeyboardEvent) => {
        const by = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
        if (!by) return;
        e.preventDefault();
        move(i, i + by);
      },
    }),
  };
}
