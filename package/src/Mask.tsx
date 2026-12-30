import {
  Box,
  createVarsResolver,
  factory,
  getBaseValue,
  getRadius,
  StylesApiProps,
  useProps,
  useRandomClassName,
  useStyles,
  type BoxProps,
  type Factory,
  type MantineRadius,
  type StyleProp,
} from '@mantine/core';
import { useIsomorphicEffect, useReducedMotion } from '@mantine/hooks';
import React, { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import {
  clampValue,
  FADE_LAYER,
  fadeMask,
  generateSmoothedLinearGradient,
  generateSmoothedRadialGradient,
  getLinearCenterPercent,
  isFocusVisible,
  normalizeFeather,
  parseAngleDegrees,
} from './lib';
import { MaskGroup, useMaskGroupContext } from './MaskGroup';
import { MaskMediaVariables } from './MaskMediaVariables';
import { useGlide, type MaskPoint } from './use-glide';
import { usePointerInside, type ClientPoint } from './use-pointer-inside';
import classes from './Mask.module.css';

/** Available mask variants */
export type MaskVariant = 'radial' | 'linear';

export type MaskStylesNames = 'root' | 'mask';

export type MaskCssVariables = {
  root: '--mask-radius';
  mask: '--mask-transparency-end' | '--mask-transparency-start' | '--mask-opacity';
};

export type MaskActivation = 'always' | 'hover' | 'focus' | 'pointer';

export type MaskAnimation = 'lerp' | 'none';

export interface MaskProps extends BoxProps, StylesApiProps<MaskFactory> {
  /** Mask component variant @default 'radial' */
  variant?: MaskVariant;

  /** Linear gradient angle (deg) when `variant="linear"`. @default 90 */
  maskAngle?: number | string;

  /** Mask content */
  children?: React.ReactNode;

  /** Tab index applied to root element (useful with `activation="focus"`). */
  tabIndex?: number;

  /** Enable cursor-follow mask. When false, the mask uses static coordinates. @default false */
  withCursorMask?: boolean;

  /**
   * Track the pointer, or a finger, on the entire document instead of only inside the component.
   * When enabled, `clampToBounds` and `clampPadding` are ignored.
   * @default false
   */
  trackPointerOnDocument?: boolean;

  /** Horizontal position of the mask center in percentages when `withCursorMask` is false. @default 50 */
  maskX?: number;

  /** Vertical position of the mask center in percentages when `withCursorMask` is false. @default 50 */
  maskY?: number;

  /** Controls gradient start stop (percentage). @default 0 */
  maskTransparencyStart?: number;

  /** Controls gradient end stop (percentage). @default 100 */
  maskTransparencyEnd?: number;

  /**
   * Controls gradient feathering as a single value.
   * If set, it overrides `maskTransparencyStart` and `maskTransparencyEnd`.
   * - 0: hard edge (start=end=100)
   * - 100: full fade (start=0, end=100)
   */
  maskFeather?: number;

  /** Opacity of the masked content (0 to 1). @default 1 */
  maskOpacity?: number;

  /** Share of the distance the mask covers in 1/60 of a second (0 to 1): the lower, the slower. The glide lasts the same at any refresh rate. @default 0.12 */
  easing?: number;

  /** Radius of the mask. Accepts numbers (px) or any CSS length unit. Supports responsive object. @default 240 */
  maskRadius?: StyleProp<number | string>;

  /** Horizontal radius of the mask. If set, it overrides `maskRadius` on X axis. Supports responsive object. */
  maskRadiusX?: StyleProp<number | string>;

  /** Vertical radius of the mask. If set, it overrides `maskRadius` on Y axis. Supports responsive object. */
  maskRadiusY?: StyleProp<number | string>;

  /** Invert mask: hide center and show outside. @default false */
  invertMask?: boolean;

  /** Cursor offset on X axis (px) when `withCursorMask` is true. @default 0 */
  cursorOffsetX?: number;

  /** Cursor offset on Y axis (px) when `withCursorMask` is true. @default 0 */
  cursorOffsetY?: number;

  /** Constrain cursor-follow mask to stay inside container bounds when possible. @default false */
  clampToBounds?: boolean;

  /** Extra padding (px) applied when `clampToBounds` is enabled. @default 0 */
  clampPadding?: number;

  /** Recenter the mask when container size changes. @default false */
  recenterOnResize?: boolean;

  /** Recenter the mask when children change. @default false */
  recenterOnChildrenChange?: boolean;

  /** Controls when the cursor mask is active. @default 'always' */
  activation?: MaskActivation;

  /** Controlled active state. When provided, it overrides `activation`.
   * When false, the mask is removed; the root element stays, with its children and their state.
   */
  active?: boolean;

  /** Called when active state changes due to activation events. */
  onActiveChange?: (active: boolean) => void;

  /**
   * Cursor mask animation.
   * - `lerp`: animate following cursor using `easing`
   * - `none`: follow cursor instantly
   *
   * With `prefers-reduced-motion: reduce` the mask never glides, whatever the value.
   * @default 'lerp'
   */
  animation?: MaskAnimation;

  /**
   * CSS transition applied to the mask when `active` changes, written for `opacity`
   * (e.g. `'opacity 300ms ease'`). When set, the mask fades in/out instead of
   * appearing/disappearing instantly, except with `prefers-reduced-motion: reduce`.
   */
  maskTransition?: string;

  /** Called with the current spotlight position `{ x, y }` whenever it changes. */
  onPositionChange?: (position: { x: number; y: number }) => void;

  /** Enable smoothed gradient transitions using eased multi-stop gradients.
   * Eliminates the hard edge / bright ring artifact in both radial and linear variants.
   * @default false
   */
  maskSmoothing?: boolean;

  /** Border radius
   * @default 0
   */
  radius?: MantineRadius | (string & {}) | number;
}

export type MaskFactory = Factory<{
  props: MaskProps;
  ref: HTMLDivElement;
  stylesNames: MaskStylesNames;
  variant: MaskVariant;
  vars: MaskCssVariables;
  staticComponents: {
    Group: typeof MaskGroup;
  };
}>;

const defaultProps: Partial<MaskProps> = {
  variant: 'radial',
  maskAngle: 90,
  withCursorMask: false,
  trackPointerOnDocument: false,
  maskX: 50,
  maskY: 50,
  maskRadius: 240,
  maskRadiusX: undefined,
  maskRadiusY: undefined,
  maskTransparencyEnd: 100,
  maskTransparencyStart: 0,
  maskFeather: undefined,
  maskOpacity: 1,
  easing: 0.12,
  invertMask: false,
  cursorOffsetX: 0,
  cursorOffsetY: 0,
  clampToBounds: false,
  clampPadding: 0,
  recenterOnResize: false,
  recenterOnChildrenChange: false,
  activation: 'always',
  active: undefined,
  onActiveChange: undefined,
  animation: 'lerp',
  maskTransition: undefined,
  onPositionChange: undefined,
  maskSmoothing: false,
  radius: 0,
};

const varsResolver = createVarsResolver<MaskFactory>(
  (_, { radius, maskTransparencyEnd, maskTransparencyStart, maskFeather, maskOpacity }) => {
    const hasFeather = maskFeather !== undefined;
    const featherPercent = hasFeather ? normalizeFeather(maskFeather) : undefined;
    const computedStart = hasFeather ? 100 - (featherPercent ?? 0) : maskTransparencyStart;
    const computedEnd = hasFeather ? 100 : maskTransparencyEnd;

    return {
      root: {
        '--mask-radius': radius === undefined ? undefined : getRadius(radius),
      },
      mask: {
        '--mask-transparency-end': computedEnd !== undefined ? `${computedEnd}%` : undefined,
        '--mask-transparency-start': computedStart !== undefined ? `${computedStart}%` : undefined,
        '--mask-opacity': maskOpacity?.toString(),
      },
    };
  }
);

export const Mask = factory<MaskFactory>((_props) => {
  const { ref, ...restProps } = _props as typeof _props & { ref?: React.Ref<HTMLDivElement> };
  const props = useProps('Mask', defaultProps, restProps);

  const {
    variant,
    maskAngle,
    children,
    radius,
    withCursorMask,
    trackPointerOnDocument,
    tabIndex,
    maskX,
    maskY,
    maskRadius,
    maskRadiusX,
    maskRadiusY,
    maskTransparencyEnd,
    maskTransparencyStart,
    maskFeather,
    maskOpacity,
    easing,
    invertMask,
    cursorOffsetX,
    cursorOffsetY,
    clampToBounds,
    clampPadding,
    recenterOnResize,
    recenterOnChildrenChange,
    activation,
    active,
    onActiveChange,
    animation,
    maskTransition,
    onPositionChange,
    maskSmoothing,

    classNames,
    style,
    styles,
    unstyled,
    vars,
    className,

    ...others
  } = props;

  const getStyles = useStyles<MaskFactory>({
    name: 'Mask',
    props,
    classes,
    className,
    style,
    classNames,
    styles,
    unstyled,
    vars,
    varsResolver,
  });

  const groupContext = useMaskGroupContext();
  const responsiveClassName = useRandomClassName();

  const maskRadiusBase = getBaseValue(maskRadius) ?? 240;
  const maskRadiusXBase = getBaseValue(maskRadiusX);
  const maskRadiusYBase = getBaseValue(maskRadiusY);

  const maskRef = useRef<HTMLDivElement>(null);
  const [maskSize, setMaskSize] = useState({ width: 0, height: 0 });

  const reduceMotion = useReducedMotion();
  const glides = animation === 'lerp' && !reduceMotion;

  // The light, in px of the masked content; `null` is the middle, wherever that is,
  // until something moves it: CSS centers it, on the server and at any size.
  const light = useGlide<MaskPoint | null>(null, {
    easing: easing!,
    animate: glides,
    rest: 0.25,
  });
  // The static mask, in percentages.
  const spot = useGlide<MaskPoint>(
    { x: maskX ?? 50, y: maskY ?? 50 },
    { easing: easing!, animate: glides, rest: 0.005 }
  );

  const [uncontrolledActive, setUncontrolledActive] = useState(activation === 'always');
  const isActive = active ?? (activation === 'always' ? true : uncontrolledActive);

  useEffect(() => {
    if (activation === 'always') {
      setUncontrolledActive(true);
    } else {
      setUncontrolledActive(false);
    }
  }, [activation]);

  const setActive = (nextActive: boolean) => {
    if (active === undefined) {
      setUncontrolledActive(nextActive);
    }

    onActiveChange?.(nextActive);
  };

  const { glideTo: glideLight, jumpTo: jumpLight, targetRef: lightTargetRef } = light;
  const { glideTo: glideSpot } = spot;
  // Where the mask was pressed, until the focus that a press may bring.
  const pressedAtRef = useRef<ClientPoint | null>(null);

  useEffect(() => {
    glideSpot({ x: maskX ?? 50, y: maskY ?? 50 });
  }, [glideSpot, maskX, maskY]);

  const fadeRef = useRef<Animation | null>(null);
  const wasMaskedRef = useRef(isActive);
  useIsomorphicEffect(() => {
    if (wasMaskedRef.current !== isActive && maskTransition && maskRef.current) {
      fadeRef.current = fadeMask(maskRef.current, isActive, fadeRef.current);
    }
    wasMaskedRef.current = isActive;
  }, [isActive]);

  // Only the linear band and `onPositionChange` need the size in JavaScript.
  const needsSize = variant === 'linear' || (!!withCursorMask && !!onPositionChange);
  useIsomorphicEffect(() => {
    const node = maskRef.current;
    if (!needsSize || !node) {
      return undefined;
    }

    const measure = () => {
      const { width, height } = node.getBoundingClientRect();
      setMaskSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height }
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [needsSize]);

  useEffect(() => {
    const node = maskRef.current;
    if (!recenterOnResize || !node) {
      return undefined;
    }

    const observer = new ResizeObserver(() => jumpLight(null));
    observer.observe(node);
    return () => observer.disconnect();
  }, [recenterOnResize, jumpLight]);

  useEffect(() => {
    const node = maskRef.current;
    if (!recenterOnChildrenChange || !node) {
      return undefined;
    }

    const observer = new MutationObserver(() => jumpLight(null));
    observer.observe(node, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [recenterOnChildrenChange, jumpLight]);

  const moved = light.point !== null;
  const measured = maskSize.width > 0;
  const lightX = light.point ? light.point.x : maskSize.width / 2;
  const lightY = light.point ? light.point.y : maskSize.height / 2;
  const spotX = glides ? spot.point.x : (maskX ?? 50);
  const spotY = glides ? spot.point.y : (maskY ?? 50);

  // Notify position changes
  useEffect(() => {
    if (!onPositionChange) {
      return;
    }

    if (!withCursorMask) {
      onPositionChange({ x: spotX, y: spotY });
    } else if (moved || measured) {
      onPositionChange({ x: lightX, y: lightY });
    }
  }, [onPositionChange, withCursorMask, moved, measured, lightX, lightY, spotX, spotY]);

  /** Sends the light to a point of the masked content. */
  const moveLight = useCallback(
    (rect: DOMRect, x: number, y: number) =>
      glideLight({ x, y }, { x: rect.width / 2, y: rect.height / 2 }),
    [glideLight]
  );

  const updateFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const rect = maskRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }

      const rawX = clientX - rect.left + (cursorOffsetX ?? 0);
      const rawY = clientY - rect.top + (cursorOffsetY ?? 0);

      const shouldClamp = clampToBounds && !trackPointerOnDocument;

      if (!shouldClamp) {
        moveLight(rect, rawX, rawY);
        return;
      }

      const radiusXNumber =
        typeof maskRadiusXBase === 'number'
          ? maskRadiusXBase
          : typeof maskRadiusBase === 'number'
            ? maskRadiusBase
            : undefined;
      const radiusYNumber =
        typeof maskRadiusYBase === 'number'
          ? maskRadiusYBase
          : typeof maskRadiusBase === 'number'
            ? maskRadiusBase
            : undefined;

      const radiusXForClamp = radiusXNumber ?? 0;
      const radiusYForClamp = radiusYNumber ?? 0;

      const padding = clampPadding ?? 0;
      const minX = radiusXForClamp + padding;
      const maxX = rect.width - radiusXForClamp - padding;
      const minY = radiusYForClamp + padding;
      const maxY = rect.height - radiusYForClamp - padding;

      moveLight(rect, clampValue(rawX, minX, maxX), clampValue(rawY, minY, maxY));
    },
    [
      clampToBounds,
      clampPadding,
      cursorOffsetX,
      cursorOffsetY,
      maskRadiusBase,
      maskRadiusXBase,
      maskRadiusYBase,
      moveLight,
      trackPointerOnDocument,
    ]
  );

  useEffect(() => {
    if (!withCursorMask || !trackPointerOnDocument) {
      return undefined;
    }

    const handlePointer = (event: PointerEvent) =>
      updateFromClientPoint(event.clientX, event.clientY);
    // A finger that scrolls the page sends no more pointer events, touch events only.
    const handleTouchMove = (event: TouchEvent) =>
      updateFromClientPoint(event.touches[0].clientX, event.touches[0].clientY);

    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('pointermove', handlePointer);
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('pointermove', handlePointer);
      document.removeEventListener('touchmove', handleTouchMove);
    };
  }, [trackPointerOnDocument, updateFromClientPoint, withCursorMask]);

  // Consume group context position when inside a Mask.Group
  useIsomorphicEffect(() => {
    if (!groupContext || !withCursorMask || !isActive) {
      return;
    }

    if (groupContext.pointerInside) {
      updateFromClientPoint(groupContext.clientX, groupContext.clientY);
    }
  }, [
    groupContext?.clientX,
    groupContext?.clientY,
    groupContext?.pointerInside,
    withCursorMask,
    isActive,
    updateFromClientPoint,
  ]);

  const { insideRef, handlers: insideHandlers } = usePointerInside({
    onEnter: () => {
      if (activation === 'hover' || activation === 'pointer') {
        setActive(true);
      }
    },
    onLeave: () => {
      if (activation === 'hover' || activation === 'pointer') {
        setActive(false);
      }
    },
  });

  const followPoint = ({ clientX, clientY }: ClientPoint, follow: boolean) => {
    if (insideRef.current) {
      insideRef.current = { clientX, clientY };
    }
    if (follow && withCursorMask && !trackPointerOnDocument) {
      updateFromClientPoint(clientX, clientY);
    }
  };

  /** Keyboard focus takes the light with it: what has the focus must be seen. */
  const lightFocusedElement = (element: Element | null) => {
    // The hole of an inverted mask would hide the element instead.
    if (!withCursorMask || invertMask || !element || !maskRef.current?.contains(element)) {
      return;
    }

    const rect = maskRef.current.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    const left = box.left - rect.left;
    const top = box.top - rect.top;
    const isOver = ({ x, y }: MaskPoint) =>
      x >= left && x <= left + box.width && y >= top && y <= top + box.height;
    const middle = { x: rect.width / 2, y: rect.height / 2 };
    // A field focused by a press has the light already, at the offset from the pointer.
    const pressed = pressedAtRef.current;
    pressedAtRef.current = null;
    const isLit =
      isOver(lightTargetRef.current ?? middle) ||
      (pressed && isOver({ x: pressed.clientX - rect.left, y: pressed.clientY - rect.top }));

    if (!isLit && isFocusVisible(element)) {
      moveLight(rect, left + box.width / 2, top + box.height / 2);
    }
  };

  // A mask turned on by its owner starts from the middle, and goes where the pointer or
  // the keyboard focus already is.
  const wasActiveRef = useRef(active);
  useIsomorphicEffect(() => {
    if (active && wasActiveRef.current === false) {
      jumpLight(null);
      const pointer = groupContext?.pointerInside ? groupContext : insideRef.current;
      if (withCursorMask && pointer) {
        updateFromClientPoint(pointer.clientX, pointer.clientY);
      }
      lightFocusedElement(document.activeElement);
    }
    wasActiveRef.current = active;
  }, [active]);

  const handleFocus = (event: React.FocusEvent<HTMLDivElement>) => {
    // Next frame: the browser scrolls to the element after this event.
    const element = event.target;
    requestAnimationFrame(() => lightFocusedElement(element));
    if (activation === 'focus') {
      setActive(true);
    }
  };

  const handleBlur = () => {
    if (activation === 'focus') {
      setActive(false);
    }
  };

  const angleDegrees = parseAngleDegrees(maskAngle, 90);
  const angleValue =
    typeof maskAngle === 'number'
      ? `${maskAngle}deg`
      : typeof maskAngle === 'string'
        ? /[a-z%]/i.test(maskAngle.trim())
          ? maskAngle.trim()
          : `${maskAngle.trim()}deg`
        : '90deg';

  // The middle of the content is the middle of the band's axis at any angle.
  const linearCenter =
    withCursorMask && !moved
      ? 50
      : getLinearCenterPercent(
          withCursorMask ? lightX : (maskSize.width * spotX) / 100,
          withCursorMask ? lightY : (maskSize.height * spotY) / 100,
          maskSize.width,
          maskSize.height,
          angleDegrees
        );

  const positionX = !withCursorMask ? `${spotX}%` : moved ? `${lightX}px` : '50%';
  const positionY = !withCursorMask ? `${spotY}%` : moved ? `${lightY}px` : '50%';

  const hasTransition = !!maskTransition;
  // An inactive mask is `mask-image: none`; one that fades keeps its layers, opaque.
  const hasGradient = isActive || hasTransition;

  // Compute smoothed gradient when maskSmoothing is enabled
  const hasFeather = maskFeather !== undefined;
  const featherPercent = hasFeather ? normalizeFeather(maskFeather) : undefined;
  const computedStart = hasFeather ? 100 - (featherPercent ?? 0) : (maskTransparencyStart ?? 0);
  const computedEnd = hasFeather ? 100 : (maskTransparencyEnd ?? 100);

  // The radius comes from the variables of MaskMediaVariables, which may start from a
  // breakpoint: before it, the default one (240 px).
  let smoothingStyle: CSSProperties | undefined;

  if (maskSmoothing && hasGradient) {
    let gradientValue: string;

    if (variant === 'linear') {
      // For linear, solidSize and fadeSize match the CSS calc logic
      const solidSize = `calc(var(--mask-linear-radius, 15rem) * ${computedStart / 100})`;
      const fadeSize = `calc(var(--mask-linear-radius, 15rem) * ${computedEnd / 100})`;

      gradientValue = generateSmoothedLinearGradient({
        angle: angleValue,
        center: `${linearCenter}%`,
        solidSize,
        fadeSize,
        invert: !!invertMask,
      });
    } else {
      gradientValue = generateSmoothedRadialGradient({
        shape: 'ellipse',
        radiusX: 'var(--mask-radial-radius-x, 15rem)',
        radiusY: 'var(--mask-radial-radius-y, 15rem)',
        x: positionX,
        y: positionY,
        start: computedStart,
        end: computedEnd,
        invert: !!invertMask,
      });
    }

    if (hasTransition) {
      gradientValue += `, ${FADE_LAYER}`;
    }

    smoothingStyle = {
      WebkitMaskImage: gradientValue,
      maskImage: gradientValue,
    } as CSSProperties;
  }

  const maskContent = (
    <div
      ref={maskRef}
      {...getStyles('mask', {
        style: {
          '--mask-angle': angleValue,
          '--mask-linear-center': `${linearCenter}%`,
          '--mask-linear-start': computedStart / 100,
          '--mask-linear-end': computedEnd / 100,
          '--mask-x': positionX,
          '--mask-y': positionY,
          '--mask-transition': maskTransition,
          // `active={false}` shows the content as it is.
          ...(active === false && activation === 'always' ? { '--mask-opacity': 1 } : null),
          ...smoothingStyle,
        },
      })}
      data-variant={!maskSmoothing ? variant : undefined}
      data-invert={!maskSmoothing ? invertMask : undefined}
      data-active={isActive ? undefined : false}
      data-fade={hasTransition || undefined}
    >
      {children}
    </div>
  );

  return (
    <>
      <MaskMediaVariables
        maskRadius={maskRadius}
        maskRadiusX={maskRadiusX}
        maskRadiusY={maskRadiusY}
        selector={`.${responsiveClassName}`}
      />
      <Box
        ref={ref}
        {...getStyles('root', { className: responsiveClassName })}
        data-with-cursor={withCursorMask}
        {...insideHandlers}
        // A press comes before the activation it causes, by `hover` or by `focus`.
        onPointerDown={(event) => {
          pressedAtRef.current = { clientX: event.clientX, clientY: event.clientY };
          followPoint(event, true);
        }}
        onPointerMove={(event) => {
          if (!event.buttons) {
            pressedAtRef.current = null;
          }
          followPoint(event, isActive);
        }}
        onTouchMove={(event) => followPoint(event.touches[0], isActive)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        tabIndex={activation === 'focus' ? (tabIndex ?? 0) : tabIndex}
        {...others}
      >
        {maskContent}
      </Box>
    </>
  );
});

Mask.classes = classes;
Mask.displayName = 'Mask';
Mask.Group = MaskGroup;
