/** The layer of a mask image that `--mask-outside` makes opaque, as in Mask.module.css. */
const FADE_LAYER = 'linear-gradient(rgb(255 255 255 / var(--mask-outside, 0)) 0 0)';

/** Splits a computed list, leaving the commas inside `cubic-bezier()` and the like. */
const splitList = (value: string) => value.split(/,\s*(?![^(]*\))/);

/** The timing a computed `transition` gives to `opacity`, or `null` when it gives none. */
function getFadeTiming(style: CSSStyleDeclaration): KeyframeAnimationOptions | null {
  const properties = splitList(style.transitionProperty ?? '');
  const index = Math.max(properties.lastIndexOf('opacity'), properties.lastIndexOf('all'));
  if (index < 0) {
    return null;
  }

  // Computed lists are in seconds, and a shorter one repeats
  const at = (value: string) => {
    const list = splitList(value);
    return list[index % list.length];
  };
  const duration = parseFloat(at(style.transitionDuration)) * 1000;
  if (!(duration > 0)) {
    return null;
  }

  return {
    duration,
    delay: parseFloat(at(style.transitionDelay)) * 1000 || 0,
    easing: at(style.transitionTimingFunction),
    fill: 'backwards',
  };
}

/**
 * Fades the mask in or out with the timing of its own CSS transition, from where the
 * previous fade got to.
 *
 * A mask image cannot be interpolated, so what changes is `--mask-outside`, the opacity
 * of the plain layer added to its gradient. It is animated here because WebKit paints the end value
 * at once when a CSS transition changes a custom property used by a mask.
 */
function fadeMask(
  node: HTMLElement,
  visible: boolean,
  previous: Animation | null
): Animation | null {
  const style = getComputedStyle(node);
  const timing = getFadeTiming(style);
  const from =
    previous?.playState === 'running'
      ? style.getPropertyValue('--mask-outside').trim()
      : visible
        ? '1'
        : '0';
  previous?.cancel();

  if (!timing || !node.animate) {
    return null;
  }

  return node.animate({ '--mask-outside': [from, visible ? '0' : '1'] }, timing);
}

export { FADE_LAYER, fadeMask, getFadeTiming };
