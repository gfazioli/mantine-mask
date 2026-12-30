import { useCallback, useEffect, useRef, useState } from 'react';
import { FRAME, glideStep } from './lib';

export interface MaskPoint {
  x: number;
  y: number;
}

interface UseGlideOptions {
  /** Share of the distance covered in one 60 Hz frame (0 to 1) */
  easing: number;
  /** When false the point goes to its target at once */
  animate: boolean;
  /** Distance from the target at which the point lands on it */
  rest: number;
}

/**
 * A point that glides to its target and stops there: no frame is requested at rest.
 * `null` is the point nobody has moved yet.
 */
export function useGlide<T extends MaskPoint | null>(initial: T, options: UseGlideOptions) {
  const [point, setPoint] = useState<MaskPoint | T>(initial);
  const pointRef = useRef<MaskPoint | T>(initial);
  const targetRef = useRef<MaskPoint | T>(initial);
  const frameRef = useRef(0);
  const timeRef = useRef(0);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const place = useCallback((next: MaskPoint | T) => {
    const prev = pointRef.current;
    if (next?.x !== prev?.x || next?.y !== prev?.y) {
      pointRef.current = next;
      setPoint(next);
    }
  }, []);

  const stop = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
  }, []);

  /** Puts the point somewhere, with no glide. */
  const jumpTo = useCallback(
    (next: MaskPoint | T) => {
      stop();
      targetRef.current = next;
      place(next);
    },
    [place, stop]
  );

  /** Sends the point to a target; `from` is where it starts when nobody has moved it yet. */
  const glideTo = useCallback(
    (target: MaskPoint, from?: MaskPoint) => {
      if (!optionsRef.current.animate) {
        jumpTo(target);
        return;
      }

      targetRef.current = target;
      if (pointRef.current === null && from) {
        place(from);
      }
      const { x, y } = pointRef.current ?? target;
      if (frameRef.current || (x === target.x && y === target.y)) {
        return;
      }

      const step = (now: number) => {
        const { easing, animate, rest } = optionsRef.current;
        const current = pointRef.current;
        const goal = targetRef.current;
        if (!current || !goal || !animate) {
          jumpTo(goal);
          return;
        }

        const elapsed = timeRef.current ? now - timeRef.current : FRAME;
        timeRef.current = now;
        const next = {
          x: glideStep(current.x, goal.x, easing, elapsed, rest),
          y: glideStep(current.y, goal.y, easing, elapsed, rest),
        };
        place(next);

        const arrived = next.x === goal.x && next.y === goal.y;
        frameRef.current = arrived || easing <= 0 ? 0 : requestAnimationFrame(step);
      };

      timeRef.current = 0;
      frameRef.current = requestAnimationFrame(step);
    },
    [jumpTo, place]
  );

  useEffect(() => stop, [stop]);

  return { point, targetRef, glideTo, jumpTo };
}
