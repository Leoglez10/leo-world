import { Vector2, Vector3 } from 'three';
import { START, START_VIEW } from '../nubi/layout';
import { createWalker } from './sphere';

/** What controls write and the frame loop reads. Plain mutable state: none of it should re-render React. */
export function createGame() {
  return {
    walker: createWalker(START, START_VIEW),
    /** Held keys, x right and y forwards. */
    keys: new Vector2(),
    /** The on-screen stick, from a drag. */
    stick: new Vector2(),
    /** A click or tap in normalised device coordinates, until the frame loop turns it into a destination. */
    tap: null as Vector2 | null,
    /** Where the traveller is walking to on their own. */
    target: null as Vector3 | null,
    /** Seconds since the planet woke up, or -1. */
    awakeFor: -1,
  };
}
export type Game = ReturnType<typeof createGame>;
