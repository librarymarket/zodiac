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
   * The pause control, if present.
   */
  protected pauseBtn: HTMLElement | null = null;

  /**
   * Whether autoplay has been paused by the controls.
   */
  protected pausedByControls = false;

  /**
   * The play control, if present.
   */
  protected playBtn: HTMLElement | null = null;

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

    const items = this.zodiac.getItems();
    const total = items.length;

    items.forEach((_item, index) => {
      const indicator = document.createElement('button');
      const label = this.options.indicatorText
        .replace('@position', (index + 1).toString())
        .replace('@total', total.toString())
        .trim();

      indicator.classList.add('zodiac-indicator');
      indicator.setAttribute('aria-label', label);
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
   * Moves focus to another control if the focused control was just hidden.
   *
   * Without this, hiding the focused play or pause control would drop focus
   * to the document body and keyboard users would lose their place.
   *
   * @param activeElement - The element that had focus before the update.
   * @param from - The control that may have just been hidden.
   * @param to - The control to move focus to.
   */
  protected moveFocusFromHiddenControl(activeElement: Element | null, from: HTMLElement, to: HTMLElement): void {
    if (activeElement === from && from.classList.contains('zodiac-hidden')) {
      to.focus();
    }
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
  protected setUpPlayPauseControls(): void {
    const sliderElement = this.zodiac.getSliderElement();

    this.playBtn = sliderElement.querySelector<HTMLElement>('[data-zodiac-play]');
    this.pauseBtn = sliderElement.querySelector<HTMLElement>('[data-zodiac-pause]');

    if (!this.playBtn && !this.pauseBtn) {
      return;
    }

    this.pausedByControls = this.options.pauseOnLoad;

    this.bindPlayPauseButton(this.playBtn, 'play');
    this.bindPlayPauseButton(this.pauseBtn, 'pause');

    const eventBus = this.zodiac.getEventBus();

    eventBus.on(['play'], () => {
      this.pausedByControls = false;
      this.updatePlayPauseControls();
    });

    eventBus.on(['pause'], () => {
      this.pausedByControls = true;
      this.updatePlayPauseControls();
    });

    // Autoplay may be turned on or off by a media query.
    eventBus.on(['updateEffectiveOptions.after'], () => this.updatePlayPauseControls());

    this.updatePlayPauseControls();
  }

  /**
   * Sync the play and pause controls with the current autoplay state.
   *
   * The controls are disabled when autoplay is not enabled. When both controls
   * exist and autoplay is enabled, only the one that applies is shown; a lone
   * control is never hidden, or the user would have no way to use it again.
   */
  protected updatePlayPauseControls(): void {
    const enabled = this.isAutoplayEnabled();

    [this.playBtn, this.pauseBtn].forEach((button) => button?.toggleAttribute('disabled', !enabled));

    if (this.playBtn && this.pauseBtn) {
      const playing = enabled && !this.pausedByControls;

      // Read focus before hiding anything, since a hidden element can lose it.
      const activeElement = document.activeElement;

      this.playBtn.classList.toggle('zodiac-hidden', playing);
      this.pauseBtn.classList.toggle('zodiac-hidden', enabled && !playing);

      this.moveFocusFromHiddenControl(activeElement, this.playBtn, this.pauseBtn);
      this.moveFocusFromHiddenControl(activeElement, this.pauseBtn, this.playBtn);
    }
  }

}
