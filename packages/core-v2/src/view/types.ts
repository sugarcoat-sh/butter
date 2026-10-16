import type { Component } from "vue";

/** Props accepted by a Vue component definition. */
export type PropsOf<T> = T extends abstract new (...args: any[]) => {
  $props: infer P;
}
  ? P
  : T extends (props: infer P, ...args: any[]) => any
    ? P
    : never;

/**
 * A view is a recipe for creating a Vue component, not a mounted instance.
 *
 * Forward navigation uses the recipe to create a mounted history entry. That
 * instance remains mounted until a committed back operation pops it.
 *
 * @typeParam T - The component mounted by the recipe.
 */
export interface OriginView<T extends Component = Component> {
  /** The Vue component definition that will be mounted for this recipe. */
  readonly component: T;
  /** Props passed to the component when the recipe is mounted. */
  readonly props?: Readonly<PropsOf<T>>;
  /**
   * A developer-facing recipe identity used in diagnostics and as the prefix
   * of generated scene-node keys. It does not make Vue reuse an instance.
   */
  readonly key?: string;
  /** A human-readable label used by diagnostics and DOM data attributes. */
  readonly name?: string;
}

/** Optional developer-facing metadata for an {@link OriginView} recipe. */
export interface OriginViewOptions {
  /**
   * Stable recipe identity used in diagnostics and generated node-key prefixes.
   * It does not preserve or reuse a mounted Vue component instance.
   */
  key?: string;
  /** Human-readable label used by inspectors and DOM data attributes. */
  name?: string;
}
