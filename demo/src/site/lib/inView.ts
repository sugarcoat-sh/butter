import { onBeforeUnmount, onMounted, ref, type Ref } from "vue";

/** Whether `target` is at least partly on screen. */
export function useInView(
  target: Ref<HTMLElement | null>,
  rootMargin = "0px",
): Ref<boolean> {
  const visible = ref(false);
  let observer: IntersectionObserver | undefined;
  onMounted(() => {
    observer = new IntersectionObserver(
      ([entry]) => {
        visible.value = entry?.isIntersecting ?? false;
      },
      { rootMargin },
    );
    if (target.value) observer.observe(target.value);
  });
  onBeforeUnmount(() => observer?.disconnect());
  return visible;
}

export const prefersReducedMotion = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
