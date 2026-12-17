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
   * Whether the slider is being dragged.
   */
  protected dragging = false;

  /**
   * Whether a focusable element inside the slider has focus.
   */
  protected focused = false;

  /**
   * Whether the cursor is over the slider.
   */
  protected hovered = false;

  /**
   * Whether the autoplay has been stopped by the controls.
   */
  protected stoppedByControls: boolean = false;

  /**
   * {@inheritDoc ComponentBase.mount}
   */
  public mount(zodiac: Zodiac): void {
    super.mount(zodiac);

    this.stoppedByControls = this.options.pauseOnLoad;

    this.start();
    this.pauseOnDrag();
    this.pauseOnFocus();
    this.pauseOnHover();

    const eventBus = this.zodiac.getEventBus();

    // Reconfigure autoplay when the options are rebuilt.
    eventBus.on(['updateEffectiveOptions.after'], () => {
      this.stop();
      this.start();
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
   * Determines if autoplay is enabled with a positive interval duration.
   *
   * @returns Whether autoplay is enabled.
   */
  protected isEnabled(): boolean {
    const { autoplay, autoplaySpeed } = this.options;

    return autoplay && autoplaySpeed > 0;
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
   * Determines if auto-rotation is currently held back.
   *
   * Auto-rotation is held back while the user has paused it with the controls,
   * or while the slider is being dragged, has focus, or is hovered (if
   * `pauseOnHover` is enabled).
   *
   * @returns Whether auto-rotation is held back.
   */
  protected isSuppressed(): boolean {
    return this.stoppedByControls
      || this.dragging
      || this.focused
      || (this.options.pauseOnHover && this.hovered);
  }

  /**
   * Pauses the slider's auto-rotation when the slider is being dragged.
   */
  protected pauseOnDrag(): void {
    this.zodiac.getEventBus().on(['drag.before'], () => {
      this.dragging = true;
      this.stop();
    });

    this.zodiac.getEventBus().on(['drag.after'], () => {
      this.dragging = false;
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
        this.focused = true;
        this.stop();
      }
    });

    sliderElement.addEventListener('focusout', (event) => {
      if (this.isFocusableDescendant(event.target as Element)) {
        this.focused = false;
        this.start();
      }
    });
  }

  /**
   * Pauses the slider's auto-rotation on hover (if applicable).
   *
   * The hover state is always tracked so that it is accurate if `pauseOnHover`
   * is changed by a media query. If `pauseOnHover` is true, auto-rotation is
   * stopped when the cursor enters the slider element and resumed when it
   * leaves.
   */
  protected pauseOnHover(): void {
    const sliderElement = this.zodiac.getSliderElement();

    sliderElement.addEventListener('mouseenter', () => {
      this.hovered = true;

      if (this.options.pauseOnHover) {
        this.stop();
      }
    });

    sliderElement.addEventListener('mouseleave', () => {
      this.hovered = false;
      this.start();
    });
  }

  /**
   * Auto-rotates the slider using the configured interval.
   */
  protected start(): void {
    if (!this.isEnabled() || this.isSuppressed()) {
      return;
    }

    // Prevent multiple autoplay intervals from occurring simultaneously.
    this.stop();

    // Create an interval to continuously switch to the next item on a delay.
    this.interval = setInterval(() => {
      this.zodiac.getEventBus().emit(['autoplay.before']);
      this.zodiac.next();
      this.zodiac.getEventBus().emit(['autoplay.after']);
    }, this.options.autoplaySpeed);
  }

  /**
   * Stops the slider's auto-rotation (if applicable).
   */
  protected stop(): void {
    clearInterval(this.interval);
  }

}
