import MatchMediaMock from '../../matchMediaMock';
import { htmlFixture, htmlFixtureFocusableSelectors } from '../../fixtures/html';

import Zodiac from '../../../src/zodiac';
import { Utilities } from '../../../src/utilities';

const defaultSelector = '.zodiac';

const matchMedia = new MatchMediaMock();
let sliderWidth = 1400;

describe('Track', () => {
  describe('getClonedSlide()', () => {
    beforeEach(() => {
      document.body.innerHTML = htmlFixtureFocusableSelectors;
    });

    test.each(Utilities.focusableSelectors)('should not allow cloned content to recieve focus', (selector) => {
      const zodiac = new Zodiac(defaultSelector).mount();

      const clones = zodiac.getTrackElement().querySelectorAll(`.zodiac-cloned`);

      clones.forEach((clone) => {
        const focusableItems = clone.querySelectorAll(selector);

        focusableItems.forEach((focusableItem) => {
          expect(focusableItem.getAttribute('tabindex')).toBe('-1');
        });
      });
    });
  });

  describe('initializeTrack()', () => {
    beforeEach(() => {
      document.body.innerHTML = htmlFixture;

      document.querySelector<HTMLElement>('.zodiac')!.style.width = `${sliderWidth}px`;
      document.querySelector<HTMLElement>('.zodiac-inner')!.style.width = `${sliderWidth}px`;
    });

    test('should calculate item and track widths', () => {
      new Zodiac(defaultSelector, {
        itemsPerView: 4,
        gap: 8,
      }).mount();

      const trackWidth = document.querySelector<HTMLElement>('.zodiac-track')!.getBoundingClientRect().width;
      const itemWidth = document.querySelector<HTMLElement>('.zodiac-item')!.getBoundingClientRect().width;

      expect(trackWidth).toBe(7700);
      expect(itemWidth).toBe(342);
    });

    test('should calculate item and track widths with infiniteScrolling disabled', () => {
      new Zodiac(defaultSelector, {
        infiniteScrolling: false,
        itemsPerView: 4,
        gap: 8,
      }).mount();

      const trackWidth = document.querySelector<HTMLElement>('.zodiac-track')!.getBoundingClientRect().width;
      const itemWidth = document.querySelector<HTMLElement>('.zodiac-item')!.getBoundingClientRect().width;

      expect(trackWidth).toBe(3150);
      expect(itemWidth).toBe(342);
    });

    test('should throw when the inner element is missing', () => {
      document.querySelector<HTMLElement>('.zodiac-inner')!.classList.remove('zodiac-inner');

      expect(() => new Zodiac(defaultSelector).mount())
        .toThrow('Slider inner element ".zodiac-inner" was not found.');
    });
  });

  describe('updateTrackOnResize()', () => {
    beforeEach(() => {
      document.body.innerHTML = htmlFixture;

      document.querySelector<HTMLElement>('.zodiac')!.style.width = `${sliderWidth}px`;
      document.querySelector<HTMLElement>('.zodiac-inner')!.style.width = `${sliderWidth}px`;
    });

    afterEach(() => {
      matchMedia.clear();
    });

    test('should reconfigure the options when the media query changes ', () => {
      matchMedia.useMediaQuery('(min-width: 992px)');

      const modifiedOptions = {
        itemsPerView: 3,
        mediaQueryOptions: {
          '(min-width: 992px)': {
            itemsPerView: 6,
          },
        }
      };

      const zodiac = new Zodiac(defaultSelector, modifiedOptions).mount();

      expect(zodiac.getItemWidth()).toBe(233.33333333333334);

      // Simulate the slider width changing with the media query change.
      sliderWidth = 300;
      document.querySelector<HTMLElement>('.zodiac')!.style.width = `${sliderWidth}px`;
      document.querySelector<HTMLElement>('.zodiac-inner')!.style.width = `${sliderWidth}px`;

      matchMedia.useMediaQuery('(min-width: 400px)');

      // The 992px options no longer apply, so `itemsPerView` falls back to 3.
      expect(zodiac.getItemWidth()).toBe(100);
    });
  });
});
