import { getFadeTiming, glideStep } from '.';

const travel = (from: number, to: number, easing: number, hz: number, ms: number) => {
  let value = from;
  for (let time = 0; time < ms - 0.001; time += 1000 / hz) {
    value = glideStep(value, to, easing, 1000 / hz, 0.25);
  }
  return value;
};

describe('glideStep', () => {
  it('covers the share given by easing in one 60 Hz frame', () => {
    expect(glideStep(0, 100, 0.12, 1000 / 60, 0.25)).toBeCloseTo(12);
  });

  it.each([30, 120, 240])('is as far at %i Hz as at 60 Hz after the same time', (hz) => {
    expect(travel(0, 300, 0.12, hz, 200)).toBeCloseTo(travel(0, 300, 0.12, 60, 200), 6);
  });

  it.each([0.05, 0.12, 1])('lands on the target with easing %d', (easing) => {
    expect(travel(240, 300, easing, 60, 3000)).toBe(300);
  });

  it('stays put with easing 0', () => {
    expect(travel(240, 300, 0, 60, 1000)).toBe(240);
  });
});

describe('getFadeTiming', () => {
  const computed = (property: string, duration: string, easing: string, delay = '0s') =>
    ({
      transitionProperty: property,
      transitionDuration: duration,
      transitionTimingFunction: easing,
      transitionDelay: delay,
    }) as CSSStyleDeclaration;

  it('reads the timing of opacity among the others', () => {
    expect(
      getFadeTiming(
        computed('color, opacity', '1s, 0.3s', 'ease, cubic-bezier(0, 0, 1, 1)', '0s, 0.02s')
      )
    ).toEqual({ duration: 300, delay: 20, easing: 'cubic-bezier(0, 0, 1, 1)', fill: 'backwards' });
  });

  it('takes `all`, and repeats a shorter list', () => {
    expect(getFadeTiming(computed('color, all', '2s', 'linear'))).toMatchObject({ duration: 2000 });
  });

  it('is null when there is no fade: another property, or reduced motion', () => {
    expect(getFadeTiming(computed('color', '1s', 'ease'))).toBeNull();
    expect(getFadeTiming(computed('none', '0s', 'ease'))).toBeNull();
    expect(getFadeTiming(computed('all', '0s', 'ease'))).toBeNull();
  });
});
