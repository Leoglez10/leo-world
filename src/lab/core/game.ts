import { Vector2, Vector3 } from 'three';
import { PLACES, routeTo, START, START_VIEW, type Spot } from '../world/layout';
import { DOORSTEP, EXIT, type Room } from '../world/rooms';
import { createWalker, type Walker } from './sphere';

const copy = (to: Walker, from: Walker) => {
  to.up.copy(from.up);
  to.view.copy(from.view);
  to.heading.copy(from.heading);
};

/** What controls write and the frame loop reads. Plain mutable state: none of it should re-render React. */
export function createGame() {
  const outside = createWalker();
  return {
    walker: createWalker(START, START_VIEW),
    /** Held keys, x right and y forwards. */
    keys: new Vector2(),
    /** The on-screen stick, from a drag. */
    stick: new Vector2(),
    /** A click or tap in normalised device coordinates, until the frame loop turns it into a destination. */
    tap: null as Vector2 | null,
    /** Points the traveller walks through on their own; empty when they are being steered or stand still. */
    route: [] as Vector3[],
    /** Shift held. */
    run: false,
    /** Seconds since the planet woke up, or -1. */
    awakeFor: -1,
    /** The room the traveller is in, or null on the planet. */
    room: null as Room | null,
    /** What can be visited from here: the places of the planet, or the stops of the room. */
    spots: PLACES as readonly Spot[],
    /** The stop the tour is walking to: its panel is already open. */
    guided: null as string | null,
    /** The spot someone asked to visit: they go in, or see it, on getting there. */
    going: null as string | null,

    goTo(spot: Spot) {
      this.route = this.room ? [spot.front.clone()] : routeTo(this.walker.up, spot);
      this.going = spot.id;
    },
    /** Whether they have just got where they were going. Giving up the walk gives up the visit too. */
    arrives(near: string | null) {
      const there = this.going !== null && this.going === near;
      if (there || !this.route.length) this.going = null;
      return there;
    },
    /** Whether approaching this spot should open its panel on its own. */
    autoOpen(near: string | null): near is string {
      if (!near || this.guided || (this.going && this.going !== near)) return false;
      return this.room ? near !== EXIT : near === 'senal';
    },
    enter(room: Room) {
      copy(outside, this.walker);
      copy(this.walker, createWalker(DOORSTEP, START_VIEW));
      this.room = room;
      this.spots = room.spots;
      this.rest();
    },
    /** Back to the door, looking away from it. */
    exit() {
      copy(this.walker, outside);
      this.walker.heading.negate();
      this.room = null;
      this.spots = PLACES;
      this.rest();
    },
    rest() {
      this.route = [];
      this.tap = null;
      this.guided = null;
      this.going = null;
    },
  };
}
export type Game = ReturnType<typeof createGame>;
