import type { StoryId } from "./content";

/** One run of the drone game. The page writes the stick, the scene reports back. */
export type Flight = {
  /** where the pilot wants to be, -1 to 1 */
  x: number;
  y: number;
  /** arrow keys held down */
  kx: number;
  ky: number;
  onGate: (hit: boolean) => void;
  onEnd: () => void;
};
export const GATES = 14;

/** Shared between the page and the 3D scene, which reads it every frame. */
export const focus = {
  /** whose tool the camera flies to */
  role: null as StoryId | null,
  hover: null as StoryId | null,
  /** true while a story hides the city completely, so the scene can stop drawing */
  covered: false,
  flight: null as Flight | null,
};
