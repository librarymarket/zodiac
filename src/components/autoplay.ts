import Zodiac from '../zodiac';

import { ComponentBase } from './componentBase';
import { Utilities } from '../utilities';

/**
 * Adds autoplay capabilities to the slider.
 *
 * When mounted, this component will have the following possible side effects:
 * - Auto-rotation will be started (if configured correctly)
 * - Auto-rotation will be paused when the slider is being dragged
 * - Auto-rotation will be paused when a focusable element is focused
 * - Auto-rotation will be conditionally paused when hovering over the slider
 *
 * @see Utilities.focusableSelectors
 *   For a description of what qualifies as a "focusable" element.
 */
export class Autoplay extends ComponentBase {

  /**
   * The autoplay interval ID.
   */
  protected interval!: ReturnType<typeof setInterval>;

  /**
   * An `AbortController` for resetting the mouse events in `this.pauseOnHover()`.
   */
  protected abortController!: AbortController;

  /**
   * Whether the autoplay has been stopped by the controls.
   */
  protected stoppedByControls: boolean = false;

  /**
   * {@inheritDoc ComponentBase.mount}
   */
  public mount(zodiac: Zodiac): void {
    super.mount(zodiac);

    this.abortController = new AbortController();
    this.stoppedByControls = this.options.pauseOnLoad;

    this.start();
    this.pauseOnDrag();
    this.pauseOnFocus();
    this.pauseOnHover();

    const eventBus = this.zodiac.getEventBus();

    // Reconfigure autoplay and pause on hover configuration when the options
    // are rebuilt.
    eventBus.on(['updateEffectiveOptions.after'], () => {
      this.abortController.abort();

      this.abortController = new AbortController();

      this.stop();
      this.start();
      this.pauseOnHover();
    });

    eventBus.on(['play'], () => {
      this.stoppedByControls = false;
      this.start();
    });

    eventBus.on(['pause'], () => {
      this.stoppedByControls = true;
      this.stop();
    });
  }

  /**
   * Determines if the event target is a focusable element inside the slider.
   *
   * @param target - The target of a focus event.
   *
   * @returns Whether the target is a focusable descendant of the slider.
   */
  protected isFocusableDescendant(target: Element): boolean {
    const sliderElement = this.zodiac.getSliderElement();

    return target !== sliderElement && target.matches(Utilities.focusableSelectors.join(', '));
  }

  /**
   * Pauses the slider's auto-rotation when the slider is being dragged.
   */
  protected pauseOnDrag(): void {
    this.zodiac.getEventBus().on(['drag.before'], () => {
      this.stop();
    });

    this.zodiac.getEventBus().on(['drag.after'], () => {
      this.start();
    });
  }

  /**
   * Pauses the slider's auto-rotation when any focusable element is focused.
   *
   * The listeners are delegated to the slider element so that focusable
   * elements created after mounting (e.g. indicator controls) are included.
   */
  protected pauseOnFocus(): void {
    const sliderElement = this.zodiac.getSliderElement();

    sliderElement.addEventListener('focusin', (event) => {
      if (this.isFocusableDescendant(event.target as Element)) {
        this.stop();
      }
    });

    sliderElement.addEventListener('focusout', (event) => {
      if (this.isFocusableDescendant(event.target as Element)) {
        this.start();
      }
    });
  }

  /**
   * Pauses the slider's auto-rotation on hover (if applicable).
   *
   * If `pauseOnHover` is true, the slider's auto-rotation will be stopped when
   * the user's cursor enters the slider element, then resumed when it leaves.
   */
  protected pauseOnHover(): void {
    if (!this.options.pauseOnHover) {
      // This is a no-op method if pause on hover is not enabled.
      return;
    }

    const sliderElement = this.zodiac.getSliderElement();

    sliderElement.addEventListener('mouseenter', () => {
      this.stop();
    }, { signal: this.abortController.signal });
    sliderElement.addEventListener('mouseleave', () => {
      this.start();
    }, { signal: this.abortController.signal });
  }

  /**
   * Auto-rotates the slider using the configured interval.
   */
  protected start(): void {
    const { autoplay, autoplaySpeed } = this.options;

    // Check if autoplay is enabled with a positive interval duration.
    if (autoplay && autoplaySpeed && autoplaySpeed > 0 && !this.stoppedByControls) {
      // Prevent multiple autoplay intervals from occurring simultaneously.
      this.stop();

      // Create an interval to continuously switch to the next item on a delay.
      this.interval = setInterval(() => {
        this.zodiac.getEventBus().emit(['autoplay.before']);
        this.zodiac.next();
        this.zodiac.getEventBus().emit(['autoplay.after']);
      }, autoplaySpeed);
    }
  }

  /**
   * Stops the slider's auto-rotation (if applicable).
   */
  protected stop(): void {
    clearInterval(this.interval);
  }

}
