import MatchMediaMock from '../../matchMediaMock';

import {
  htmlFixture,
  htmlFixtureIndicators,
  htmlFixtureNoControls,
  htmlFixturePlayPauseControls,
} from '../../fixtures/html';

import Zodiac from '../../../src/zodiac';

const matchMedia = new MatchMediaMock();

describe('Controls', () => {
  describe('setupControls()', () => {
    beforeEach(() => {
      document.body.innerHTML = htmlFixture;
    });

    test('should cycle to the next slide on click', () => {
      const zodiac = new Zodiac('.zodiac').mount();

      expect(zodiac.getPosition()).toBe(0);

      document.querySelector<HTMLElement>('[data-zodiac-direction="right"]')!.click();

      expect(zodiac.getPosition()).toBe(1);
    });

    test('should cycle to the previous slide on click', () => {
      const zodiac = new Zodiac('.zodiac').mount();

      expect(zodiac.getPosition()).toBe(0);

      document.querySelector<HTMLElement>('[data-zodiac-direction="left"]')!.click();

      expect(zodiac.getPosition()).toBe(8);
    });

    test('should not throw error if there are no controls', () => {
      document.body.innerHTML = htmlFixtureNoControls;

      expect(() => new Zodiac('.zodiac').mount()).not.toThrow(TypeError);
    });

    test('should create and update indicator controls', () => {
      document.body.innerHTML = htmlFixtureIndicators;

      const zodiac = new Zodiac('.zodiac', { enableIndicators: true }).mount();
      const indicators = document.querySelectorAll<HTMLElement>('.zodiac-indicator');

      expect(indicators).toHaveLength(zodiac.getItems().length);
      expect(indicators[0].dataset.zodiacPosition).toBe('0');
      expect(indicators[0].getAttribute('aria-current')).toBe('true');
      expect(indicators[0].classList).toContain('active');

      indicators[1].click();

      expect(zodiac.getPosition()).toBe(1);
      expect(indicators[0].getAttribute('aria-current')).toBe('false');
      expect(indicators[1].getAttribute('aria-current')).toBe('true');

      jest.advanceTimersByTime(zodiac.getEffectiveOptions().transitionSpeed);
      indicators[0].click();

      expect(zodiac.getPosition()).toBe(0);
    });

    test('should ignore indicator clicks while the slider is transitioning', () => {
      document.body.innerHTML = htmlFixtureIndicators;

      const zodiac = new Zodiac('.zodiac', { enableIndicators: true }).mount();
      const indicators = document.querySelectorAll<HTMLElement>('.zodiac-indicator');

      zodiac.getEventBus().emit(['transitionDuration.before']);
      indicators[2].click();

      expect(zodiac.getPosition()).toBe(0);

      zodiac.getEventBus().emit(['transitionDuration.after']);
      indicators[2].click();

      expect(zodiac.getPosition()).toBe(2);
    });

    test('should only mark indicator elements as active', () => {
      document.body.innerHTML = htmlFixtureIndicators;

      const decoy = document.createElement('span');
      decoy.dataset.zodiacPosition = '0';
      document.querySelector('.zodiac-item')!.prepend(decoy);

      new Zodiac('.zodiac', { enableIndicators: true }).mount();

      const indicators = document.querySelectorAll<HTMLElement>('.zodiac-indicator');

      expect(indicators[0].classList).toContain('active');
      expect(indicators[0].getAttribute('aria-current')).toBe('true');
      expect(decoy.classList).not.toContain('active');
      expect(decoy.hasAttribute('aria-current')).toBe(false);
    });

    test('should label indicators with the default text', () => {
      document.body.innerHTML = htmlFixtureIndicators;

      new Zodiac('.zodiac', { enableIndicators: true }).mount();

      const indicators = document.querySelectorAll<HTMLElement>('.zodiac-indicator');

      expect(indicators[0].getAttribute('aria-label')).toBe('Go to 1');
      expect(indicators[1].getAttribute('aria-label')).toBe('Go to 2');
    });

    test('should label indicators with the indicatorText template', () => {
      document.body.innerHTML = htmlFixtureIndicators;

      new Zodiac('.zodiac', {
        enableIndicators: true,
        indicatorText: 'Show slide @position of @total',
      }).mount();

      const indicators = document.querySelectorAll<HTMLElement>('.zodiac-indicator');
      const total = indicators.length;

      expect(indicators[0].getAttribute('aria-label')).toBe(`Show slide 1 of ${total}`);
      expect(indicators[total - 1].getAttribute('aria-label')).toBe(`Show slide ${total} of ${total}`);
    });

    test('should not create indicators when there is no indicator container', () => {
      document.body.innerHTML = htmlFixture;

      expect(() => new Zodiac('.zodiac', { enableIndicators: true }).mount()).not.toThrow();
      expect(document.querySelectorAll('.zodiac-indicator')).toHaveLength(0);
    });

    test('should use existing indicators instead of creating new ones', () => {
      document.body.innerHTML = htmlFixtureIndicators;

      const indicatorList = document.querySelector('.zodiac-indicators')!;
      indicatorList.innerHTML = [0, 1].map((position) => (
        `<button class="zodiac-indicator" data-zodiac-position="${position}">Slide ${position + 1}</button>`
      )).join('');

      const zodiac = new Zodiac('.zodiac', { enableIndicators: true }).mount();
      const indicators = document.querySelectorAll<HTMLElement>('.zodiac-indicator');

      expect(indicators).toHaveLength(2);
      expect(indicators[0].hasAttribute('aria-label')).toBe(false);
      expect(indicators[0].getAttribute('aria-current')).toBe('true');

      indicators[1].click();

      expect(zodiac.getPosition()).toBe(1);
      expect(indicators[1].classList).toContain('active');
    });

    test('should not create indicators when they are disabled', () => {
      document.body.innerHTML = htmlFixtureIndicators;

      new Zodiac('.zodiac', { enableIndicators: false }).mount();

      expect(document.querySelectorAll('.zodiac-indicator')).toHaveLength(0);
    });

    test('should update play and pause control visibility on click', () => {
      document.body.innerHTML = htmlFixturePlayPauseControls;

      new Zodiac('.zodiac').mount();

      const playBtn = document.querySelector<HTMLElement>('[data-zodiac-play]')!;
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;

      expect(playBtn.classList).toContain('zodiac-hidden');
      expect(pauseBtn.classList).not.toContain('zodiac-hidden');

      pauseBtn.click();

      expect(playBtn.classList).not.toContain('zodiac-hidden');
      expect(pauseBtn.classList).toContain('zodiac-hidden');

      playBtn.click();

      expect(playBtn.classList).toContain('zodiac-hidden');
      expect(pauseBtn.classList).not.toContain('zodiac-hidden');
    });

    test('should disable the controls when autoplay is disabled', () => {
      document.body.innerHTML = htmlFixturePlayPauseControls;

      new Zodiac('.zodiac', { autoplay: false }).mount();

      const playBtn = document.querySelector<HTMLElement>('[data-zodiac-play]')!;
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;

      expect(playBtn.hasAttribute('disabled')).toBe(true);
      expect(pauseBtn.hasAttribute('disabled')).toBe(true);
    });

    test('should move focus to the shown control when toggling', () => {
      document.body.innerHTML = htmlFixturePlayPauseControls;

      new Zodiac('.zodiac').mount();

      const playBtn = document.querySelector<HTMLElement>('[data-zodiac-play]')!;
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;

      pauseBtn.focus();
      pauseBtn.click();

      expect(document.activeElement).toBe(playBtn);

      playBtn.click();

      expect(document.activeElement).toBe(pauseBtn);
    });

    test('should not move focus when the toggled control was not focused', () => {
      document.body.innerHTML = htmlFixturePlayPauseControls;

      new Zodiac('.zodiac').mount();

      const nextBtn = document.querySelector<HTMLElement>('[data-zodiac-direction="right"]')!;

      nextBtn.focus();
      document.querySelector<HTMLElement>('[data-zodiac-pause]')!.click();

      expect(document.activeElement).toBe(nextBtn);
    });

    test('should keep autoplay paused while focus moves between the controls', () => {
      document.body.innerHTML = htmlFixturePlayPauseControls;

      const zodiac = new Zodiac('.zodiac').mount();
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;

      pauseBtn.focus();
      pauseBtn.click();
      document.querySelector<HTMLElement>('[data-zodiac-play]')!.click();

      jest.advanceTimersByTime(zodiac.getEffectiveOptions().autoplaySpeed);

      expect(zodiac.getPosition()).toBe(0);
    });

    test('should wire up a lone pause control without hiding it', () => {
      document.body.innerHTML = htmlFixturePlayPauseControls.replace('<button data-zodiac-play>Play</button>', '');

      const zodiac = new Zodiac('.zodiac').mount();
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;
      const onPause = jest.fn();

      zodiac.getEventBus().on(['pause'], onPause);
      pauseBtn.click();

      expect(onPause).toHaveBeenCalledTimes(1);
      expect(pauseBtn.classList).not.toContain('zodiac-hidden');
    });

    test('should show the play control when pauseOnLoad is enabled', () => {
      document.body.innerHTML = htmlFixturePlayPauseControls;

      new Zodiac('.zodiac', { pauseOnLoad: true }).mount();

      const playBtn = document.querySelector<HTMLElement>('[data-zodiac-play]')!;
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;

      expect(playBtn.classList).not.toContain('zodiac-hidden');
      expect(pauseBtn.classList).toContain('zodiac-hidden');
    });
  });

  describe('play and pause controls with media queries', () => {
    const mediaQueryOptions = (autoplay: boolean) => ({
      autoplay: !autoplay,
      mediaQueryOptions: {
        '(min-width: 768px)': { autoplay },
      },
    });

    beforeEach(() => {
      document.body.innerHTML = htmlFixturePlayPauseControls;
      matchMedia.useMediaQuery('(min-width: 0px)');
    });

    afterEach(() => {
      matchMedia.clear();
    });

    test('should enable the controls when a media query enables autoplay', () => {
      new Zodiac('.zodiac', mediaQueryOptions(true)).mount();

      const playBtn = document.querySelector<HTMLElement>('[data-zodiac-play]')!;
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;

      expect(playBtn.hasAttribute('disabled')).toBe(true);
      expect(pauseBtn.hasAttribute('disabled')).toBe(true);

      matchMedia.useMediaQuery('(min-width: 768px)');

      expect(playBtn.hasAttribute('disabled')).toBe(false);
      expect(pauseBtn.hasAttribute('disabled')).toBe(false);
      expect(playBtn.classList).toContain('zodiac-hidden');
      expect(pauseBtn.classList).not.toContain('zodiac-hidden');
    });

    test('should disable the controls when a media query disables autoplay', () => {
      new Zodiac('.zodiac', mediaQueryOptions(false)).mount();

      const playBtn = document.querySelector<HTMLElement>('[data-zodiac-play]')!;
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;

      expect(pauseBtn.hasAttribute('disabled')).toBe(false);
      expect(playBtn.classList).toContain('zodiac-hidden');

      matchMedia.useMediaQuery('(min-width: 768px)');

      expect(playBtn.hasAttribute('disabled')).toBe(true);
      expect(pauseBtn.hasAttribute('disabled')).toBe(true);
      expect(playBtn.classList).not.toContain('zodiac-hidden');
      expect(pauseBtn.classList).not.toContain('zodiac-hidden');
    });

    test('should keep the paused state across media query changes', () => {
      new Zodiac('.zodiac', mediaQueryOptions(false)).mount();

      const playBtn = document.querySelector<HTMLElement>('[data-zodiac-play]')!;
      const pauseBtn = document.querySelector<HTMLElement>('[data-zodiac-pause]')!;

      pauseBtn.click();
      matchMedia.useMediaQuery('(min-width: 768px)');
      matchMedia.useMediaQuery('(min-width: 0px)');

      expect(playBtn.classList).not.toContain('zodiac-hidden');
      expect(pauseBtn.classList).toContain('zodiac-hidden');
    });
  });
});
