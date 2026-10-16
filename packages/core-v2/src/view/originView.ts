import { markRaw, type Component } from "vue";
import type { OriginView, OriginViewOptions, PropsOf } from "./types";

let viewSequence = 0;

function componentName(component: Component): string | undefined {
  return typeof component === "object" && "name" in component
    ? String(component.name)
    : undefined;
}

/**
 * Turn a component and props into a lightweight, reusable view recipe.
 *
 * Components are marked raw so Vue never attempts to proxy their definitions
 * when recipes are placed in reactive scene/history structures.
 *
 * @param component - Vue component definition to mount.
 * @param props - Props captured by the recipe.
 * @param options - Optional recipe identity and diagnostic name.
 * @returns An immutable, reusable component recipe. It is not a Vue instance.
 *
 * @example
 * ```ts
 * const profile = originView(
 *   ProfileView,
 *   { userId: "42" },
 *   { key: "profile-42", name: "Profile" },
 * );
 * ```
 */
export function originView<T extends Component = Component>(
  component: T,
  props?: PropsOf<T>,
  options: OriginViewOptions = {},
): OriginView<T> {
  const name = options.name ?? componentName(component);
  return markRaw({
    component: markRaw(component),
    props,
    key: options.key ?? `${name ?? "view"}-${++viewSequence}`,
    name,
  });
}
