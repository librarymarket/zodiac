import Zodiac from '../zodiac';

import { ComponentBase } from './componentBase';

/**
 * Adds UI control capabilities to the slider.
 */
export class Controls extends ComponentBase {

  /**
   * A flag that determines whether movement by controls is allowed.
   */
  protected allowControlMovement = true;

  /**
   * {@inheritDoc ComponentBase.mount}
   */
  public mount(zodiac: Zodiac): void {
    super.mount(zodiac);

    this.determineIfControlMovementAllowed();

    if (this.options.enableIndicators) {
      this.createIndicatorControls();
      this.setUpIndicatorControls();
    }

    this.setUpNextPreviousControls();
    this.setUpPlayPauseControls();
  }

  /**
   * Emit the given event when the button is clicked.
   *
   * @param button - The button to bind, if present.
   * @param event - The event to emit on click.
   */
  protected bindPlayPauseButton(button: HTMLElement | null, event: 'play' | 'pause'): void {
    button?.addEventListener('click', () => {
      this.zodiac.getEventBus().emit([event]);
    });
  }

  /**
   * Create an indicator control for each slider item.
   */
  protected createIndicatorControls(): void {
    const indicatorList = this.zodiac.getSliderElement().querySelector('.zodiac-indicators');

    if (!indicatorList || indicatorList.querySelector('.zodiac-indicator')) {
      return;
    }

    this.zodiac.getItems().forEach((_item, index) => {
      const indicator = document.createElement('button');

      indicator.classList.add('zodiac-indicator');
      indicator.setAttribute('aria-label', `Go to ${index + 1}`);
      indicator.setAttribute('aria-current', 'false');
      indicator.setAttribute('type', 'button');
      indicator.dataset.zodiacPosition = index.toString();

      indicatorList.appendChild(indicator);
    });
  }

  /**
   * Determines if movement by controls is allowed.
   *
   * Movement by controls is disabled when the slider is actively transitioning.
   */
  protected determineIfControlMovementAllowed(): void {
    const eventBus = this.zodiac.getEventBus();

    eventBus.on(['transitionDuration.before'], () => this.allowControlMovement = false);
    eventBus.on(['transitionDuration.after'], () => this.allowControlMovement = true);
  }

  /**
   * Determines if autoplay is enabled for the slider.
   */
  protected isAutoplayEnabled(): boolean {
    return this.options.autoplay && this.options.autoplaySpeed > 0;
  }

  /**
   * Set up indicator controls.
   */
  protected setUpIndicatorControls(): void {
    const sliderElement = this.zodiac.getSliderElement();

    const indicators = sliderElement.querySelectorAll<HTMLElement>('.zodiac-indicator');

    indicators.forEach((indicator) => {
      indicator.addEventListener('click', (event) => {
        event.preventDefault();

        const position = indicator.dataset.zodiacPosition;

        if (position !== undefined && this.allowControlMovement) {
          this.zodiac.move(Number(position));
        }
      });
    });

    const updateIndicators = () => {
      const currentPosition = this.zodiac.getPosition();

      indicators.forEach((indicator) => {
        const isActive = indicator.dataset.zodiacPosition === currentPosition.toString();

        indicator.classList.toggle('active', isActive);
        indicator.setAttribute('aria-current', isActive ? 'true' : 'false');
      });
    };

    updateIndicators();
    this.zodiac.getEventBus().on(['move.after', 'drag.after'], updateIndicators);
  }

  /**
   * Set up the next and previous controls.
   */
  protected setUpNextPreviousControls(): void {
    const sliderElement = this.zodiac.getSliderElement();

    const nextBtn = sliderElement.querySelector('[data-zodiac-direction="right"]');

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (this.allowControlMovement) {
          this.zodiac.next();
        }
      });
    }

    const prevBtn = sliderElement.querySelector('[data-zodiac-direction="left"]');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (this.allowControlMovement) {
          this.zodiac.previous();
        }
      });
    }
  }

  /**
   * Set up the play and pause controls.
   */
  protected setUpPlayPauseControls() {
    const sliderElement = this.zodiac.getSliderElement();

    const playBtn = sliderElement.querySelector<HTMLElement>('[data-zodiac-play]');
    const pauseBtn = sliderElement.querySelector<HTMLElement>('[data-zodiac-pause]');

    const buttons = [playBtn, pauseBtn].filter((button): button is HTMLElement => button !== null);

    if (buttons.length === 0) {
      return;
    }

    if (!this.isAutoplayEnabled()) {
      buttons.forEach((button) => button.setAttribute('disabled', 'true'));
      return;
    }

    this.bindPlayPauseButton(playBtn, 'play');
    this.bindPlayPauseButton(pauseBtn, 'pause');

    // Only swap visibility when both buttons exist; hiding a lone button would
    // leave the user with no way to use it again.
    if (playBtn && pauseBtn) {
      this.syncPlayPauseVisibility(playBtn, pauseBtn);
    }
  }

  /**
   * Show only the button that applies to the current autoplay state.
   *
   * @param playBtn - The play button.
   * @param pauseBtn - The pause button.
   */
  protected syncPlayPauseVisibility(playBtn: HTMLElement, pauseBtn: HTMLElement): void {
    const updateControls = (playing: boolean) => {
      playBtn.classList.toggle('zodiac-hidden', playing);
      pauseBtn.classList.toggle('zodiac-hidden', !playing);
    };

    updateControls(!this.options.pauseOnLoad);

    const eventBus = this.zodiac.getEventBus();

    eventBus.on(['play'], () => updateControls(true));
    eventBus.on(['pause'], () => updateControls(false));
  }

}
