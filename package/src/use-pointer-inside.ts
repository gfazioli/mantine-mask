import { useRef } from 'react';

export interface ClientPoint {
  clientX: number;
  clientY: number;
}

interface UsePointerInsideOptions {
  onEnter: (point: ClientPoint) => void;
  onLeave: () => void;
}

/**
 * When the pointer enters and leaves an element, and where it is meanwhile (`null` outside).
 *
 * A finger leaves when it is lifted. Its pointer leaves before that, as soon as the
 * browser takes the stroke to scroll the page, while the finger still slides.
 */
export function usePointerInside(options: UsePointerInsideOptions) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const insideRef = useRef<ClientPoint | null>(null);
  const touchingRef = useRef(false);

  const leave = () => {
    insideRef.current = null;
    optionsRef.current.onLeave();
  };

  const onPointerEnter = ({ clientX, clientY }: React.PointerEvent) => {
    insideRef.current = { clientX, clientY };
    optionsRef.current.onEnter({ clientX, clientY });
  };

  const onPointerLeave = (event: React.PointerEvent) => {
    if (!touchingRef.current || event.pointerType === 'mouse') {
      leave();
    }
  };

  // On the element touched: it hears the end of the stroke even if it is gone from the page.
  const onTouchStart = ({ target, currentTarget }: React.TouchEvent) => {
    const onLift = (event: Event) => {
      const { touches } = event as TouchEvent;
      if (Array.from(touches).some((touch) => currentTarget.contains(touch.target as Node))) {
        return; // another finger is still here
      }

      target.removeEventListener('touchend', onLift);
      target.removeEventListener('touchcancel', onLift);
      if (touchingRef.current) {
        touchingRef.current = false;
        leave();
      }
    };

    touchingRef.current = true;
    target.addEventListener('touchend', onLift);
    target.addEventListener('touchcancel', onLift);
  };

  return { insideRef, handlers: { onPointerEnter, onPointerLeave, onTouchStart } };
}
