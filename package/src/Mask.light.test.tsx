import { MantineProvider } from '@mantine/core';
import { act, fireEvent, render } from '@testing-library/react';
import React, { useState } from 'react';
import { renderToString } from 'react-dom/server.node';
import { Mask, type MaskProps } from './Mask';

const BOX = { left: 10, top: 20, width: 480, height: 300 };

/** Frames run by hand, at the pace each test wants. */
let frames: Map<number, FrameRequestCallback>;
let now = 0;
const runFrames = (count: number, ms = 1000 / 60) =>
  act(() => {
    for (let i = 0; i < count; i++) {
      now += ms;
      const due = [...frames.values()];
      frames.clear();
      due.forEach((callback) => callback(now));
    }
  });

let reduced = false;
const matchMedia = window.matchMedia;

beforeEach(() => {
  frames = new Map();
  now = 1000;
  reduced = false;
  let id = 0;
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.set(++id, callback);
    return id;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((key) => {
    frames.delete(key);
  });
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect(
    this: Element
  ) {
    const own = this.getAttribute('data-rect');
    const [x, y, width, height] = own
      ? own.split(' ').map(Number)
      : [BOX.left, BOX.top, BOX.width, BOX.height];
    return new DOMRect(x, y, width, height);
  });
  window.matchMedia = ((query: string) => ({
    ...matchMedia(query),
    matches: reduced && query.includes('reduced-motion'),
  })) as typeof window.matchMedia;
});

afterEach(() => {
  jest.restoreAllMocks();
  window.matchMedia = matchMedia;
});

const setup = (props: MaskProps) => {
  let update: (next: MaskProps) => void = () => {};
  function Parent() {
    const [extra, setExtra] = useState<MaskProps>({});
    update = (next) => act(() => setExtra((prev) => ({ ...prev, ...next })));
    return (
      <MantineProvider>
        <Mask {...props} {...extra}>
          {extra.children ?? props.children ?? <div>content</div>}
        </Mask>
      </MantineProvider>
    );
  }
  const view = render(<Parent />);
  const root = view.container.querySelector('.mantine-Mask-root') as HTMLElement;
  const mask = view.container.querySelector('.mantine-Mask-mask') as HTMLElement;
  const at = () => [
    mask.style.getPropertyValue('--mask-x'),
    mask.style.getPropertyValue('--mask-y'),
  ];
  return { ...view, root, mask, at, update: (next: MaskProps) => update(next) };
};

const point = (x: number, y: number) => ({ clientX: BOX.left + x, clientY: BOX.top + y });

describe('Mask light: glide', () => {
  it.each([0.05, 0.12, 0.9])('ends under the pointer and stops, easing %d', (easing) => {
    const { root, at } = setup({ withCursorMask: true, easing });
    expect(frames.size).toBe(0);

    fireEvent.pointerMove(root, point(300, 200));
    expect(frames.size).toBe(1);
    runFrames(200);
    expect(at()).toEqual(['300px', '200px']);
    expect(frames.size).toBe(0);
  });

  it('is at the same place after the same time at 60 and at 120 Hz', () => {
    const positions = [60, 120].map((hz) => {
      const { root, at, unmount } = setup({ withCursorMask: true });
      fireEvent.pointerMove(root, point(400, 60));
      // The first frame counts as one at 60 Hz; the time is measured from there.
      runFrames(1);
      runFrames(hz / 5, 1000 / hz);
      const [x, y] = at().map(parseFloat);
      unmount();
      return { x, y };
    });

    expect(positions[0].x).toBeGreaterThan(300);
    expect(positions[0].x).toBeLessThan(400);
    expect(positions[1].x).toBeCloseTo(positions[0].x, 4);
    expect(positions[1].y).toBeCloseTo(positions[0].y, 4);
  });

  it('goes to the pointer at once with reduced motion, whatever the animation', () => {
    reduced = true;
    const { root, at } = setup({ withCursorMask: true, animation: 'lerp' });
    fireEvent.pointerMove(root, point(300, 200));
    expect(at()).toEqual(['300px', '200px']);
    expect(frames.size).toBe(0);
  });

  it('moves a static mask at once with reduced motion', () => {
    reduced = true;
    const { at, update } = setup({ maskX: 10, maskY: 10 });
    update({ maskX: 80 });
    expect(at()).toEqual(['80%', '10%']);
    expect(frames.size).toBe(0);
  });

  it('glides a static mask to its exact place', () => {
    const { at, update } = setup({ maskX: 10, maskY: 10 });
    update({ maskX: 80 });
    runFrames(5);
    expect(parseFloat(at()[0])).toBeGreaterThan(10);
    expect(parseFloat(at()[0])).toBeLessThan(80);
    runFrames(200);
    expect(at()).toEqual(['80%', '10%']);
    expect(frames.size).toBe(0);
  });
});

describe('Mask light: the middle', () => {
  it('is in the middle whatever the size, until something moves it', () => {
    const { at, root } = setup({ withCursorMask: true });
    expect(at()).toEqual(['50%', '50%']);
    runFrames(60);
    expect(at()).toEqual(['50%', '50%']);

    // The glide starts from the middle of the box as it is now.
    fireEvent.pointerMove(root, point(300, 150));
    runFrames(1);
    expect(parseFloat(at()[0])).toBeCloseTo(240 + 60 * 0.12);
    expect(at()[1]).toBe('150px');
  });

  it('is in the middle in the HTML of the server', () => {
    for (const variant of ['radial', 'linear'] as const) {
      const html = renderToString(
        <MantineProvider>
          <Mask withCursorMask variant={variant}>
            content
          </Mask>
        </MantineProvider>
      );
      expect(html).toContain('--mask-x:50%;--mask-y:50%');
      expect(html).toContain('--mask-linear-center:50%');
    }
  });

  it('goes under a pointer that is inside when the mask is turned on', () => {
    const { at, root, update } = setup({ withCursorMask: true, active: false, animation: 'none' });
    fireEvent.pointerEnter(root, point(60, 70));
    fireEvent.pointerMove(root, point(300, 200));
    expect(at()).toEqual(['50%', '50%']);
    update({ active: true });
    expect(at()).toEqual(['300px', '200px']);
  });

  it('is in the middle each time the mask is turned on', () => {
    const { at, root, update } = setup({ withCursorMask: true, active: false, animation: 'none' });
    update({ active: true });
    expect(at()).toEqual(['50%', '50%']);

    fireEvent.pointerMove(root, point(300, 200));
    expect(at()).toEqual(['300px', '200px']);
    update({ active: false });
    update({ active: true });
    expect(at()).toEqual(['50%', '50%']);
  });

  it('goes back to the middle on a resize only with recenterOnResize', () => {
    const observers: (() => void)[] = [];
    const Original = window.ResizeObserver;
    window.ResizeObserver = class {
      constructor(callback: () => void) {
        observers.push(callback);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;

    for (const recenterOnResize of [false, true]) {
      const { at, root, unmount } = setup({
        withCursorMask: true,
        animation: 'none',
        recenterOnResize,
      });
      fireEvent.pointerMove(root, point(300, 200));
      act(() => observers.splice(0).forEach((callback) => callback()));
      expect(at()).toEqual(recenterOnResize ? ['50%', '50%'] : ['300px', '200px']);
      unmount();
    }
    window.ResizeObserver = Original;
  });

  it('reports the middle in pixels to onPositionChange', () => {
    const onPositionChange = jest.fn();
    setup({ withCursorMask: true, onPositionChange });
    expect(onPositionChange.mock.calls).toEqual([[{ x: 240, y: 150 }]]);
  });
});

describe('Mask light: touch', () => {
  it('goes where a finger taps', () => {
    const { at, root } = setup({ withCursorMask: true, animation: 'none' });
    fireEvent.pointerDown(root, { pointerType: 'touch', ...point(100, 100) });
    expect(at()).toEqual(['100px', '100px']);
  });

  it('follows a finger whose stroke the browser took to scroll the page', () => {
    const { at, root } = setup({ withCursorMask: true, animation: 'none' });
    fireEvent.pointerDown(root, { pointerType: 'touch', ...point(100, 100) });
    fireEvent.pointerCancel(root, { pointerType: 'touch' });
    fireEvent.touchMove(root, { touches: [point(290, 110)] });
    expect(at()).toEqual(['290px', '110px']);
  });

  it('follows a finger anywhere with trackPointerOnDocument', () => {
    const { at } = setup({ withCursorMask: true, animation: 'none', trackPointerOnDocument: true });
    fireEvent.pointerDown(document.body, { pointerType: 'touch', ...point(-5, 40) });
    expect(at()).toEqual(['-5px', '40px']);
    fireEvent.touchMove(document.body, { touches: [point(600, 90)] });
    expect(at()).toEqual(['600px', '90px']);
  });

  it.each(['hover', 'pointer', 'focus'] as const)(
    'goes where a tap activates it: %s',
    (activation) => {
      const { at, root } = setup({ withCursorMask: true, animation: 'none', activation });
      // One task: nothing is rendered between the two.
      act(() => {
        fireEvent.pointerEnter(root, { pointerType: 'touch', ...point(100, 100) });
        fireEvent.pointerDown(root, { pointerType: 'touch', ...point(100, 100) });
      });
      expect(at()).toEqual(['100px', '100px']);
    }
  );

  it('goes where a tap makes its owner turn it on', () => {
    function Owner() {
      const [active, setActive] = useState(false);
      return (
        <MantineProvider>
          <Mask
            withCursorMask
            animation="none"
            activation="hover"
            active={active}
            onActiveChange={setActive}
          >
            content
          </Mask>
        </MantineProvider>
      );
    }
    const { container } = render(<Owner />);
    const root = container.querySelector('.mantine-Mask-root') as HTMLElement;
    const mask = container.querySelector('.mantine-Mask-mask') as HTMLElement;
    act(() => {
      fireEvent.pointerEnter(root, { pointerType: 'touch', ...point(100, 100) });
      fireEvent.pointerDown(root, { pointerType: 'touch', ...point(100, 100) });
    });
    expect(mask).not.toHaveAttribute('data-active');
    expect(mask.style.getPropertyValue('--mask-x')).toBe('100px');
  });

  it('stays on until the finger is lifted, whoever takes the stroke', () => {
    const onActiveChange = jest.fn();
    const { mask, root } = setup({ withCursorMask: true, activation: 'hover', onActiveChange });
    fireEvent.pointerEnter(root, { pointerType: 'touch', ...point(100, 100) });
    fireEvent.touchStart(root, { touches: [point(100, 100)] });
    fireEvent.pointerCancel(root, { pointerType: 'touch' });
    fireEvent.pointerLeave(root, { pointerType: 'touch' });
    expect(mask).not.toHaveAttribute('data-active');
    // One finger of two
    fireEvent.touchEnd(root, { touches: [{ ...point(200, 100), target: root }] });
    expect(mask).not.toHaveAttribute('data-active');
    fireEvent.touchEnd(root, { touches: [] });
    expect(mask).toHaveAttribute('data-active', 'false');
    expect(onActiveChange.mock.calls).toEqual([[true], [false]]);

    // The next one is a mouse, with no touch to wait for.
    fireEvent.pointerEnter(root, { pointerType: 'mouse', ...point(100, 100) });
    fireEvent.pointerLeave(root, { pointerType: 'mouse' });
    expect(mask).toHaveAttribute('data-active', 'false');
  });

  it('follows a finger inside a Mask.Group', () => {
    const { container } = render(
      <MantineProvider>
        <Mask.Group>
          <Mask withCursorMask animation="none">
            content
          </Mask>
        </Mask.Group>
      </MantineProvider>
    );
    const group = container.querySelector('.mantine-MaskGroup-root') as HTMLElement;
    const mask = container.querySelector('.mantine-Mask-mask') as HTMLElement;
    fireEvent.pointerEnter(group, { pointerType: 'touch', ...point(70, 80) });
    expect(mask.style.getPropertyValue('--mask-x')).toBe('70px');
    fireEvent.touchStart(group, { touches: [point(70, 80)] });
    fireEvent.pointerCancel(group, { pointerType: 'touch' });
    fireEvent.pointerLeave(group, { pointerType: 'touch' });
    fireEvent.touchMove(group, { touches: [point(200, 90)] });
    runFrames(1);
    expect(mask.style.getPropertyValue('--mask-x')).toBe('200px');
    fireEvent.touchEnd(group, { touches: [] });
    fireEvent.touchMove(group, { touches: [point(300, 90)] });
    runFrames(1);
    expect(mask.style.getPropertyValue('--mask-x')).toBe('200px');
  });
});

describe('Mask light: focus', () => {
  // Rects in the page: the box is at 10, 20.
  const link = (
    <>
      <a href="#far" data-rect="405 280 40 20">
        far
      </a>
      <a href="#near" data-rect="230 160 60 20">
        middle
      </a>
    </>
  );
  const focus = (name: string, container: HTMLElement) => {
    const element = [...container.querySelectorAll('a')].find((a) => a.textContent === name)!;
    act(() => element.focus());
    runFrames(1);
    return element;
  };

  it('goes to the focused element, then follows the pointer again', () => {
    const { at, root, container } = setup({
      withCursorMask: true,
      animation: 'none',
      children: link,
    });
    focus('far', container);
    expect(at()).toEqual(['415px', '270px']);
    fireEvent.pointerMove(root, point(30, 40));
    expect(at()).toEqual(['30px', '40px']);
  });

  it('reaches an element in a corner even with clampToBounds and an offset', () => {
    const { at, container } = setup({
      withCursorMask: true,
      animation: 'none',
      clampToBounds: true,
      maskRadius: 100,
      cursorOffsetX: 50,
      children: link,
    });
    focus('far', container);
    expect(at()).toEqual(['415px', '270px']);
  });

  it('stays where it is when the element is already under it', () => {
    const { at, container } = setup({
      withCursorMask: true,
      animation: 'none',
      children: link,
    });
    focus('middle', container);
    expect(at()).toEqual(['50%', '50%']);
  });

  it('stays at its offset when the element is under the pointer', () => {
    const { at, root, container } = setup({
      withCursorMask: true,
      animation: 'none',
      cursorOffsetY: -60,
      children: link,
    });
    fireEvent.pointerEnter(root, point(415, 270));
    fireEvent.pointerDown(root, point(415, 270));
    focus('far', container);
    expect(at()).toEqual(['415px', '210px']);
  });

  it('stays at its offset when the element is focused by a finger already lifted', () => {
    const { at, root, container } = setup({
      withCursorMask: true,
      animation: 'none',
      cursorOffsetY: -60,
      children: link,
    });
    fireEvent.pointerEnter(root, { pointerType: 'touch', ...point(415, 270) });
    fireEvent.pointerDown(root, { pointerType: 'touch', ...point(415, 270) });
    fireEvent.pointerLeave(root, { pointerType: 'touch' });
    focus('far', container);
    expect(at()).toEqual(['415px', '210px']);
  });

  it('goes to the element under a pointer that has not pressed it', () => {
    const { at, root, container } = setup({
      withCursorMask: true,
      animation: 'none',
      cursorOffsetY: -60,
      children: link,
    });
    fireEvent.pointerEnter(root, point(415, 270));
    fireEvent.pointerMove(root, point(415, 270));
    expect(at()).toEqual(['415px', '210px']);
    focus('far', container);
    expect(at()).toEqual(['415px', '270px']);
  });

  it('goes to the element under a pointer whose light went back to the middle', () => {
    let resize = () => {};
    const observer = jest.spyOn(window, 'ResizeObserver').mockImplementation((callback) => {
      resize = () => act(() => callback([], {} as ResizeObserver));
      return { observe() {}, unobserve() {}, disconnect() {} };
    });
    const { at, root, container } = setup({
      withCursorMask: true,
      animation: 'none',
      recenterOnResize: true,
      children: link,
    });
    fireEvent.pointerEnter(root, point(415, 270));
    fireEvent.pointerMove(root, point(415, 270));
    resize();
    expect(at()).toEqual(['50%', '50%']);
    focus('far', container);
    expect(at()).toEqual(['415px', '270px']);
    observer.mockRestore();
  });

  it('comes back to an element with a pointer at rest on it', () => {
    const { at, root, container } = setup({
      withCursorMask: true,
      animation: 'none',
      children: link,
    });
    fireEvent.pointerEnter(root, point(400, 265));
    fireEvent.pointerDown(root, point(400, 265));
    focus('far', container);
    expect(at()).toEqual(['400px', '265px']);
    focus('middle', container);
    expect(at()).toEqual(['250px', '150px']);
    focus('far', container);
    expect(at()).toEqual(['415px', '270px']);
  });

  it('goes to the focused element of a mask turned on in a group with the pointer inside', () => {
    let turnOn = () => {};
    function Owner() {
      const [active, setActive] = useState(false);
      turnOn = () => act(() => setActive(true));
      return (
        <MantineProvider>
          <Mask.Group>
            <Mask withCursorMask animation="none" active={active}>
              {link}
            </Mask>
          </Mask.Group>
        </MantineProvider>
      );
    }
    const { container } = render(<Owner />);
    const mask = container.querySelector('.mantine-Mask-mask') as HTMLElement;
    focus('far', container);
    fireEvent.pointerEnter(container.querySelector('.mantine-MaskGroup-root')!, point(60, 70));
    turnOn();
    expect(mask.style.getPropertyValue('--mask-x')).toBe('415px');
  });

  it('goes to the element that has the focus when the mask is turned on', () => {
    const { at, update, container } = setup({
      withCursorMask: true,
      animation: 'none',
      active: false,
      children: link,
    });
    focus('far', container);
    update({ active: true });
    expect(at()).toEqual(['415px', '270px']);
  });

  it('does not bring the hole of an inverted mask over the element', () => {
    const { at, container } = setup({
      withCursorMask: true,
      animation: 'none',
      invertMask: true,
      children: link,
    });
    focus('far', container);
    expect(at()).toEqual(['50%', '50%']);
  });
});

describe('Mask: active', () => {
  function Counter() {
    const [count, setCount] = useState(0);
    return (
      <button type="button" onClick={() => setCount(count + 1)}>
        {count}
      </button>
    );
  }

  it('keeps the root, what is on it and the state of the children', () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container, root, mask, update } = setup({
      active: true,
      maskOpacity: 0.5,
      className: 'mine',
      style: { position: 'absolute' },
      children: <Counter />,
      ...({ ref, id: 'light' } as object),
    });
    fireEvent.click(container.querySelector('button')!);
    update({ active: false });

    expect(container.querySelector('#light')).toBe(root);
    expect(ref.current).toBe(root);
    expect(root).toHaveClass('mine');
    expect(root).toHaveStyle({ position: 'absolute' });
    expect(container.querySelector('button')).toHaveTextContent('1');

    expect(mask).toHaveAttribute('data-active', 'false');
    expect(mask).not.toHaveAttribute('data-fade');
    expect(mask.style.getPropertyValue('--mask-opacity')).toBe('1');
    update({ active: true });
    expect(mask.style.getPropertyValue('--mask-opacity')).toBe('0.5');
  });

  it('leaves no smoothed gradient on an inactive mask, unless it fades', () => {
    const { mask, update } = setup({ active: false, maskSmoothing: true });
    expect(mask.style.maskImage).toBeFalsy();
    update({ maskTransition: 'opacity 1s' });
    expect(mask).toHaveAttribute('data-fade', 'true');
    expect(mask.style.maskImage).toContain('--mask-outside');
  });

  it('fades with the timing of maskTransition, and turns back from where it is', () => {
    let outside = '';
    let timing = { transitionProperty: 'opacity', transitionDuration: '0.6s' };
    jest.spyOn(window, 'getComputedStyle').mockImplementation(
      () =>
        ({
          ...timing,
          transitionDelay: '0s',
          transitionTimingFunction: 'linear',
          getPropertyValue: () => outside,
        }) as unknown as CSSStyleDeclaration
    );
    const animate = jest.fn((..._args: unknown[]) => ({ playState: 'running', cancel: jest.fn() }));
    const { mask, update } = setup({ active: true, maskTransition: 'opacity 600ms linear' });
    mask.animate = animate as unknown as typeof mask.animate;
    const last = () => animate.mock.calls[animate.mock.calls.length - 1];

    update({ maskRadius: 100 });
    expect(animate).not.toHaveBeenCalled();
    update({ active: false });
    expect(last()).toEqual([
      { '--mask-outside': ['0', '1'] },
      { duration: 600, delay: 0, easing: 'linear', fill: 'backwards' },
    ]);
    outside = '0.4';
    update({ active: true });
    expect(last()[0]).toEqual({ '--mask-outside': ['0.4', '0'] });

    // Reduced motion: the stylesheet takes the transition away
    timing = { transitionProperty: 'none', transitionDuration: '0s' };
    update({ active: false });
    expect(animate).toHaveBeenCalledTimes(2);
  });
});
