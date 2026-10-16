import { defineComponent, h, type Component } from "vue";

export function component(name: string): Component {
  return defineComponent({ name, render: () => h("div", name) });
}
