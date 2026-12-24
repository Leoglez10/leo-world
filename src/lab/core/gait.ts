/** Hip to knee and knee to ankle, in metres: the joints in assets-src/planet.js. */
export const KNEE = 0.26;
export const ANKLE = 0.25;
/** Metres a second. Running is by Shift or on the way to a place chosen by name. */
export const WALK = 1.9;
export const RUN = 3.7;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far a leg swings from the vertical, in radians. */
const swingOf = (run: number) => mix(0.48, 0.85, run);

/** How fast the cycle turns for the ground covered, so that a planted foot stays where it landed. */
export const phasePerMetre = (run: number) => 1 / ((KNEE + ANKLE) * swingOf(run) * mix(1, 1.15, run));

/**
 * Every joint for one moment of the walk. `phase` turns once every two steps, `pace` goes from standing (0) to moving (1)
 * and `run` from walking (0) to running (1). Positive angles swing a limb forwards.
 */
export function gait(phase: number, pace: number, run: number) {
  const swing = swingOf(run) * pace;
  const leg = (at: number) => {
    const hip = Math.sin(at) * swing;
    const passing = Math.max(0, Math.cos(at)); // 1 as the free leg passes the planted one.
    const knee = -pace * (mix(0.08, 0.3, run) + mix(0.95, 1.55, run) * passing ** 1.4);
    // Flat on the ground, toes trailing in the air.
    return { hip, knee, foot: -(hip + knee) * mix(0.9, 0.35, passing) };
  };
  const legs = [leg(phase), leg(phase + Math.PI)] as const;
  const reach = Math.max(...legs.map(({ hip, knee }) => KNEE * Math.cos(hip) + ANKLE * Math.cos(hip + knee)));
  const flight = 0.1 * run * pace * Math.sin(phase) ** 2;
  return {
    legs,
    /** Of the hips: down as the legs open, up in the flight of a run. */
    rise: reach - (KNEE + ANKLE) + flight,
    lean: pace * mix(0.05, 0.24, run),
    twist: Math.sin(phase) * pace * mix(0.1, 0.2, run),
    shoulder: -Math.sin(phase) * swing * 0.85,
    elbow: pace * mix(0.25, 1.35, run),
  };
}
