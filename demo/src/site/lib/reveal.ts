import type { Directive } from "vue";

/*
 * `v-reveal` fades an element up the first time it scrolls into view.
 * `v-reveal="120"` delays it by 120ms, for staggering siblings.
 * One shared observer serves the whole page.
 */
let observer: IntersectionObserver | undefined;

function shared() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        observer!.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  return observer;
}

export const reveal: Directive<HTMLElement, number | undefined> = {
  mounted(element, { value }) {
    element.dataset.reveal = "";
    if (value) element.style.setProperty("--reveal-delay", `${value}ms`);
    shared().observe(element);
  },
  unmounted(element) {
    observer?.unobserve(element);
  },
};
