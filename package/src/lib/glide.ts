import { clampValue } from './math';

/** One frame of a 60 Hz screen, the unit `easing` is expressed in. */
const FRAME = 1000 / 60;

/**
 * Next value of a coordinate on its way to `target`.
 *
 * `easing` is the share of the distance covered in one 60 Hz frame: the share for
 * the time that really passed follows from it, so the glide lasts the same on every
 * screen. Within `rest` of the target the value lands on it, so the glide ends there.
 */
function glideStep(
  value: number,
  target: number,
  easing: number,
  elapsed: number,
  rest: number
): number {
  const share = 1 - (1 - clampValue(easing, 0, 1)) ** (elapsed / FRAME);
  const next = value + (target - value) * share;
  return Math.abs(target - next) <= rest ? target : next;
}

export { FRAME, glideStep };
