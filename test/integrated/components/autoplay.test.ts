import { htmlFixture, htmlFixtureIndicators, htmlFixturePlayPauseControls } from '../../fixtures/html';

import Zodiac from '../../../src/zodiac';

const autoplaySpeed = 1000;

describe('Autoplay', () => {
  beforeEach(() => {
    document.body.innerHTML = htmlFixture;
  });

  describe('pauseOnFocus()', () => {
    test('should pause autoplay on focus', () => {
      const zodiac = new Zodiac('.zodiac', {
        autoplaySpeed,
      }).mount();

      const zodiacItem = document.querySelector<HTMLElement>('.zodiac-item a')!;

      zodiacItem.focus();

      jest.advanceTimersByTime(autoplaySpeed);

      // Should pause autoplay on focus.
      expect(zodiac.getPosition()).toBe(0);

      zodiacItem.blur();

      jest.advanceTimersByTime(autoplaySpeed);

      // Should continue autoplay on blur.
      expect(zodiac.getPosition()).toBe(1);
    });

    test('should pause autoplay when an indicator control is focused', () => {
      document.body.innerHTML = htmlFixtureIndicators;

      const zodiac = new Zodiac('.zodiac', {
        autoplaySpeed,
        enableIndicators: true,
      }).mount();

      const indicator = document.querySelectorAll<HTMLElement>('.zodiac-indicator')[2];

      indicator.focus();

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(0);

      indicator.blur();

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(1);
    });

    test('should not pause autoplay when the slider element itself is focused', () => {
      const zodiac = new Zodiac('.zodiac', {
        autoplaySpeed,
      }).mount();

      const sliderElement = zodiac.getSliderElement();

      sliderElement.setAttribute('tabindex', '-1');
      sliderElement.focus();

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(1);
    });
  });

  describe('pauseOnHover()', () => {
    test('should move slides after the specified speed', () => {
      new Zodiac('.zodiac', {
        autoplaySpeed,
      }).mount();

      const unmodifiedMouseover = document.body.innerHTML;

      jest.advanceTimersByTime(autoplaySpeed);

      expect(document.body.innerHTML).not.toBe(unmodifiedMouseover);
    });

    test('should pause autoplay on hover', () => {
      const zodiac = new Zodiac('.zodiac', {
        autoplaySpeed,
        pauseOnHover: true,
      }).mount();

      const zodiacElement = document.querySelector<HTMLElement>('.zodiac')!;

      zodiacElement.dispatchEvent(new MouseEvent('mouseenter', {
        view: window,
        bubbles: true,
        cancelable: true,
      }));

      jest.advanceTimersByTime(autoplaySpeed);

      // Should pause autoplay on mouseenter.
      expect(zodiac.getPosition()).toBe(0);

      zodiacElement.dispatchEvent(new MouseEvent('mouseleave', {
        view: window,
        bubbles: true,
        cancelable: true,
      }));

      jest.advanceTimersByTime(autoplaySpeed);

      // Should continue autoplay on mouseleave.
      expect(zodiac.getPosition()).toBe(1);
    });

    test('should not pause autoplay on hover if pauseOnHover is false', () => {
      const zodiac = new Zodiac('.zodiac', {
        autoplaySpeed,
        pauseOnHover: false,
      }).mount();

      const zodiacElement = document.querySelector<HTMLElement>('.zodiac')!;

      zodiacElement.dispatchEvent(new MouseEvent('mouseenter', {
        view: window,
        bubbles: true,
        cancelable: true,
      }));

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).not.toBe(0);
    });
  });

  describe('start()', () => {
    test('should not autoplay when autoplay is set to false', () => {
      const zodiac = new Zodiac('.zodiac', {
        autoplay: false,
        autoplaySpeed,
      }).mount();

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(0);
    });

    test('should start paused when pauseOnLoad is true', () => {
      const zodiac = new Zodiac('.zodiac', {
        autoplaySpeed,
        pauseOnLoad: true,
      }).mount();

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(0);

      zodiac.getEventBus().emit(['play']);
      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(1);
    });
  });

  describe('resuming while held back', () => {
    const hover = (type: 'mouseenter' | 'mouseleave') => {
      document.querySelector('.zodiac')!.dispatchEvent(new MouseEvent(type));
    };

    beforeEach(() => {
      document.body.innerHTML = htmlFixturePlayPauseControls;
    });

    test('should not resume on play while the slider is hovered', () => {
      const zodiac = new Zodiac('.zodiac', { autoplaySpeed, pauseOnHover: true }).mount();

      hover('mouseenter');
      document.querySelector<HTMLElement>('[data-zodiac-pause]')!.click();
      document.querySelector<HTMLElement>('[data-zodiac-play]')!.click();

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(0);

      hover('mouseleave');
      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(1);
    });

    test('should not resume on play while a control has focus', () => {
      const zodiac = new Zodiac('.zodiac', { autoplaySpeed, pauseOnLoad: true }).mount();
      const playBtn = document.querySelector<HTMLElement>('[data-zodiac-play]')!;

      playBtn.focus();
      playBtn.click();

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(0);

      // Focus moves to the pause control when play is clicked.
      expect(document.activeElement).toBe(document.querySelector('[data-zodiac-pause]'));

      (document.activeElement as HTMLElement).blur();
      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(1);
    });

    test('should not resume after a drag while the slider is hovered', () => {
      const zodiac = new Zodiac('.zodiac', { autoplaySpeed, pauseOnHover: true }).mount();
      const eventBus = zodiac.getEventBus();

      hover('mouseenter');
      eventBus.emit(['drag.before']);
      eventBus.emit(['drag.after']);

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(0);
    });

    test('should not resume on an options update while the slider is hovered', () => {
      const zodiac = new Zodiac('.zodiac', { autoplaySpeed, pauseOnHover: true }).mount();

      hover('mouseenter');
      zodiac.getEventBus().emit(['updateEffectiveOptions.after']);

      jest.advanceTimersByTime(autoplaySpeed);

      expect(zodiac.getPosition()).toBe(0);
    });
  });
});
