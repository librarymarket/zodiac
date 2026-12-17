import { EventBus } from './eventBus';
import { Options, OptionsInput, ResolvedOptions } from './options';

import { ComponentInterface, UpdateEffectiveOptions } from './components/componentBase';
import { Autoplay } from './components/autoplay';
import { Controls } from './components/controls';
import { ItemState } from './components/itemState';
import { LiveRegion } from './components/liveRegion';
import { Track } from './components/track';
import { Drag } from './components/drag';

/**
 * The entry point for the Zodiac Slider.
 *
 * This class contains all properties and methods shared between each component.
 *
 * Components are mounted in `Zodiac.mount()`. This function iterates over each
 * component, invoking their `mount()` method & supplying itself as an argument.
 */
export default class Zodiac {

  /**
   * The number of cloned slider items preceding the normal slider items.
   */
  protected clonedOffset!: number;

  /**
   * The slider components.
   */
  protected components: ComponentInterface[];

  /**
   * The event bus.
   */
  protected eventBus: EventBus;

  /**
   * The slider items.
   */
  protected items: NodeListOf<HTMLElement>;

  /**
   * The width of each slider item.
   */
  protected itemWidth!: number;

  /**
   * The slider options.
   */
  protected options: Options;

  /**
   * The slider's current position in the item sequence (zero-indexed).
   */
  protected position: number;

  /**
   * The CSS selector for identifying the slider.
   */
  protected selector: string;

  /**
   * The element on which the slider has been initialized.
   */
  protected readonly sliderElement: HTMLElement;

  /**
   * The slider track element.
   */
  protected readonly trackElement: HTMLElement;

  /**
   * Constructs a `Zodiac` instance based on the provided selector and options.
   *
   * @param selector - The base selector to use.
   * @param options - The options to initialize the slider with.
   */
  public constructor(selector: string, options?: OptionsInput) {
    this.eventBus = new EventBus();

    this.selector = selector;
    this.options = new Options(this.eventBus, options);

    const effectiveOptions = this.options.getEffectiveOptions();

    this.components = this.registerComponents();

    this.sliderElement = document.querySelector<HTMLElement>(this.selector)!;
    this.trackElement = this.sliderElement.querySelector<HTMLElement>(`.${effectiveOptions.classes.track}`)!;
    this.items = this.sliderElement.querySelectorAll(`.${effectiveOptions.classes.items}`);

    this.position = 0;

    // Set the slider's initial position
    this.eventBus.on(['track.after'], () => {
      this.eventBus.emit(['disableTransition.before']);
      this.next(0);
      this.eventBus.emit(['disableTransition.after']);
    });

    // Reposition the slider items on media query change.
    this.eventBus.on(['trackUpdated.after'], () => this.next(0));
  }

  /**
   * Retrieves the number of cloned slider items before the normal slider items.
   *
   * @returns The cloned offset value.
   */
  public getClonedOffset(): number {
    if (this.clonedOffset === undefined) {
      this.loadClonedOffset();
    }

    return this.clonedOffset;
  }

  /**
   * Retrieves the slider's effective options.
   *
   * @returns The slider's effective options.
   */
  public getEffectiveOptions(): ResolvedOptions {
    return this.options.getEffectiveOptions();
  }

  /**
   * Retrieves the event bus.
   *
   * @returns The event bus.
   */
  public getEventBus(): EventBus {
    return this.eventBus;
  }

  /**
   * Retrieves the total number of items.
   *
   * @returns The total number of items offset by 1.
   */
  public getItemTotal(): number {
    return this.items.length - 1;
  }

  /**
   * Retrieves the width of a slider item.
   *
   * @returns The width of individual slider items.
   */
  public getItemWidth(): number {
    return this.itemWidth;
  }

  /**
   * Retrieves the slider's items.
   *
   * @returns The slider's items.
   */
  public getItems(): NodeListOf<HTMLElement> {
    return this.items;
  }

  /**
   * Retrieves the slider's position.
   *
   * @returns The position of the slider.
   */
  public getPosition(): number {
    return this.position;
  }

  /**
   * Retrieves the slider element.
   *
   * @returns The slider element.
   */
  public getSliderElement(): HTMLElement {
    return this.sliderElement;
  }

  /**
   * Retrieves the track element.
   *
   * @returns The track element.
   */
  public getTrackElement(): HTMLElement {
    return this.trackElement;
  }

  /**
   * Mounts the sliders components.
   *
   * @param thirdPartyComponents - A list of user defined components.
   *
   * @returns The current `Zodiac` instance.
   */
  public mount(thirdPartyComponents: ComponentInterface[] = []): this {
    for (const component of this.components.concat(thirdPartyComponents)) {
      component.mount(this);
    }

    return this;
  }

  /**
   * Moves the slider based on the provided offset.
   *
   * @param position - The position to move the slider.
   */
  public move(position: number): void {
    this.eventBus.emit(['move.before']);

    const { infiniteScrolling, transitionSpeed } = this.getEffectiveOptions();

    if (infiniteScrolling) {
      this.trackElement.style.transform = `translate3d(${this.convertPositionToPixels(position)}px, 0px, 0px)`;

      // Convert the position into a value that is within range.
      const itemTotal = this.getItemTotal() + 1;
      position = (position % itemTotal + itemTotal) % itemTotal;

      setTimeout(() => {
        this.eventBus.emit(['disableTransition.before']);
        const transform = this.convertPositionToPixels(position);
        this.trackElement.style.transform = `translate3d(${transform}px, 0px, 0px)`;
        this.eventBus.emit(['disableTransition.after']);
      }, transitionSpeed);
    } else {
      if (position > this.getItemTotal()) {
        position = 0;
      }

      if (position < 0) {
        position = this.getItemTotal();
      }

      const transform = this.convertPositionToPixels(position);
      this.trackElement.style.transform = `translate3d(${transform}px, 0px, 0px)`;
    }

    this.setPosition(position);
    this.eventBus.emit(['move.after']);
  }

  /**
   * Move to the next slide.
   *
   * @param offset - How many slides to move forward.
   */
  public next(offset = 1): void {
    this.move(this.getPosition() + offset);
  }

  /**
   * Removes a custom event listener.
   *
   * @param names - A list of event names to unsubscribe.
   *
   * @returns The current `Zodiac` instance.
   */
  public off(names: string[]): this {
    this.eventBus.off(names);

    return this;
  }

  /**
   * Adds a custom event listener with a callback function.
   *
   * @param names - A list of event names to subscribe to.
   * @param callback - A callback function to run on the events.
   *
   * @returns The current `Zodiac` instance.
   */
  public on(names: string[], callback: CallableFunction): this {
    this.eventBus.on(names, callback);

    return this;
  }

  /**
   * Move to the previous slide.
   *
   * @param offset - How many slides to move forward.
   */
  public previous(offset = 1): void {
    this.move(this.getPosition() - offset);
  }

  /**
   * Sets the width of individual slider items.
   *
   * @param itemWidth - The new item width.
   */
  public setItemWidth(itemWidth: number): void {
    this.itemWidth = itemWidth;
  }

  /**
   * Sets the sliders position.
   *
   * @throws {@link RangeError}
   * Will throw an error if the position is `Nan`, less than zero, or greater
   * than the total number of items.
   *
   * @param position - The position to set.
   */
  public setPosition(position: number): void {
    if (Number.isNaN(position) || position < 0 || position > this.getItemTotal()) {
      throw new RangeError(`Invalid position: ${position}`);
    }

    this.position = Math.trunc(position);
  }

  /**
   * Converts the provided positional value into a pixel value.
   *
   * @param position - This position to convert.
   *
   * @returns The converted pixel value.
   */
  protected convertPositionToPixels(position: number): number {
    const clonedOffset = this.getClonedOffset();

    return -1 * (this.getItemWidth() * (position + clonedOffset));
  }

  /**
   * Loads the cloned offset value.
   */
  protected loadClonedOffset(): void {
    this.clonedOffset = 0;

    if (this.options.getEffectiveOptions().infiniteScrolling) {
      this.clonedOffset = this.getTrackElement().querySelectorAll('.zodiac-cloned-before').length;
    }
  }

  /**
   * Registers the required components provided by Zodiac.
   *
   * @returns A list of instantiated components.
   */
  protected registerComponents(): ComponentInterface[] {
    return [
      ItemState,
      UpdateEffectiveOptions(Track),
      UpdateEffectiveOptions(Autoplay),
      UpdateEffectiveOptions(Controls),
      UpdateEffectiveOptions(Drag),
      LiveRegion,
    ].map((Component) => new Component());
  }

}
