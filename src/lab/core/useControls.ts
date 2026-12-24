import { useEffect, type RefObject } from 'react';
import { Vector2 } from 'three';
import type { Game } from './game';

const KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
/** Pixels a pointer may wander and still count as a tap. */
const TAP_SLOP = 10;
/** Pixels from the first touch to full speed. */
const STICK_REACH = 56;

/** Keyboard on the window; on the stage, a tap walks there and a drag is a stick that starts under the finger. */
export function useControls(stage: RefObject<HTMLElement | null>, stick: RefObject<HTMLElement | null>, game: Game) {
  useEffect(() => {
    const element = stage.current!;
    const held = new Set<string>();
    let pointer: { id: number; x: number; y: number; dragging: boolean } | null = null;

    const readKeys = () => {
      game.keys.set(0, 0);
      for (const code of held) game.keys.add({ x: KEYS[code]![0], y: KEYS[code]![1] });
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Shift') game.run = true;
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]');
      if (!KEYS[event.code] || typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (window.scrollY > window.innerHeight / 2) return; // Reading the text below: arrows scroll.
      event.preventDefault();
      held.add(event.code);
      readKeys();
    };
    const keyUp = (event: KeyboardEvent) => {
      if (event.key === 'Shift') game.run = false;
      if (held.delete(event.code)) readKeys();
    };
    const release = () => {
      held.clear();
      game.run = false;
      readKeys();
      endPointer();
    };
    const endPointer = () => {
      pointer = null;
      game.stick.set(0, 0);
      stick.current?.removeAttribute('data-on');
    };
    const pointerDown = (event: PointerEvent) => {
      if (pointer || event.button !== 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
      element.setPointerCapture(event.pointerId);
    };
    const pointerMove = (event: PointerEvent) => {
      if (pointer?.id !== event.pointerId) return;
      const x = event.clientX - pointer.x;
      const y = event.clientY - pointer.y;
      const distance = Math.hypot(x, y);
      if (!pointer.dragging && distance < TAP_SLOP) return;
      pointer.dragging = true;
      const pull = Math.min(1, distance / STICK_REACH) / distance;
      game.stick.set(x * pull, -y * pull);
      const ring = stick.current;
      if (!ring) return;
      const box = element.getBoundingClientRect();
      ring.dataset.on = '';
      ring.style.translate = `${pointer.x - box.left}px ${pointer.y - box.top}px`;
      ring.style.setProperty('--x', `${x * pull * STICK_REACH}px`);
      ring.style.setProperty('--y', `${y * pull * STICK_REACH}px`);
    };
    const pointerUp = (event: PointerEvent) => {
      if (pointer?.id !== event.pointerId) return;
      if (!pointer.dragging && event.type === 'pointerup') {
        const box = element.getBoundingClientRect();
        game.tap = new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
      }
      endPointer();
    };

    const scope = new AbortController();
    const options = { signal: scope.signal };
    window.addEventListener('keydown', keyDown, options);
    window.addEventListener('keyup', keyUp, options);
    window.addEventListener('blur', release, options);
    element.addEventListener('pointerdown', pointerDown, options);
    element.addEventListener('pointermove', pointerMove, options);
    element.addEventListener('pointerup', pointerUp, options);
    element.addEventListener('pointercancel', pointerUp, options);
    return () => scope.abort();
  }, [stage, stick, game]);
}
