<script setup lang="ts">
import { ref } from "vue";
import { OriginScene, createOriginScene } from "@sugarcoat.sh/butter";
import Phone from "../../components/Phone.vue";
import { homeView } from "../kit/views";
import PlainStack from "./PlainStack.vue";

const scene = createOriginScene({ initial: homeView() });
// On narrow screens one phone shows at a time.
const shown = ref<"plain" | "butter">("butter");

const typical = [
  "Plays a fixed 350 ms animation",
  "Ignores your finger completely",
  "Can't be caught or reversed mid-way",
  "Unmounts the screen you left",
];
const buttered = [
  "Tracks your finger 1:1",
  "Catch it mid-flight, throw it back",
  "Springs out at your release velocity",
  "The previous screen is still mounted",
];
</script>

<template>
  <div class="compare">
    <div class="compare-toggle" role="tablist" aria-label="Choose a phone">
      <button
        type="button"
        role="tab"
        :aria-selected="shown === 'plain'"
        @click="shown = 'plain'"
      >
        Typical
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="shown === 'butter'"
        @click="shown = 'butter'"
      >
        Butter
      </button>
    </div>

    <figure
      class="compare-side is-plain"
      :class="{ 'is-shown': shown === 'plain' }"
    >
      <figcaption>
        <span class="compare-tag">The usual way</span>
        <code>&lt;Transition&gt; + router</code>
      </figcaption>
      <Phone class="compare-phone">
        <PlainStack />
      </Phone>
      <ul class="compare-list">
        <li v-for="line in typical" :key="line">
          <svg width="16" height="16" viewBox="0 0 16 16">
            <path
              d="m4.5 4.5 7 7m0-7-7 7"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
            />
          </svg>
          {{ line }}
        </li>
      </ul>
    </figure>

    <div class="compare-vs" aria-hidden="true"><span>vs</span></div>

    <figure
      class="compare-side is-butter"
      :class="{ 'is-shown': shown === 'butter' }"
    >
      <figcaption>
        <span class="compare-tag">With Butter</span>
        <code>&lt;OriginScene&gt;</code>
      </figcaption>
      <Phone class="compare-phone">
        <OriginScene :scene="scene" />
      </Phone>
      <ul class="compare-list">
        <li v-for="line in buttered" :key="line">
          <svg width="16" height="16" viewBox="0 0 16 16">
            <path
              d="m3.5 8.5 3 3 6-7"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          {{ line }}
        </li>
      </ul>
    </figure>
  </div>
</template>

<style scoped>
.compare {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: start;
  gap: 32px;
}

.compare-toggle {
  display: none;
}

.compare-side {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 26px;
}

.compare-phone {
  --phone-h: 700px;
  --phone-w: 340px;
}

figcaption {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.compare-tag {
  font-family: var(--display);
  font-size: 34px;
  line-height: 1;
}

.is-butter .compare-tag {
  color: var(--butter);
  font-style: italic;
}

figcaption code {
  color: var(--cream-3);
  font-family: var(--mono);
  font-size: 12px;
}

.compare-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: min(340px, 100%);
}

.compare-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--cream-2);
  font-size: 15px;
}

.compare-list svg {
  flex: none;
  padding: 4px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
}

.is-plain .compare-list svg {
  background: rgb(255 111 142 / 0.12);
  color: var(--berry);
}

.is-plain .compare-list li {
  color: var(--cream-3);
}

.is-butter .compare-list svg {
  background: rgb(127 224 176 / 0.14);
  color: var(--mint);
}

.compare-vs {
  align-self: stretch;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.compare-vs::before {
  content: "";
  position: absolute;
  top: 10%;
  bottom: 10%;
  width: 1px;
  background: linear-gradient(transparent, var(--line-strong), transparent);
}

.compare-vs span {
  position: relative;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: var(--ink);
  color: var(--cream-3);
  font-family: var(--display);
  font-size: 22px;
  font-style: italic;
}

@media (max-width: 860px) {
  .compare {
    grid-template-columns: 1fr;
    justify-items: center;
  }

  .compare-vs {
    display: none;
  }

  .compare-toggle {
    display: flex;
    padding: 4px;
    border: 1px solid var(--line);
    border-radius: 999px;
  }

  .compare-toggle button {
    padding: 8px 22px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--cream-2);
    font-weight: 550;
    cursor: pointer;
  }

  .compare-toggle button[aria-selected="true"] {
    background: var(--butter);
    color: var(--ink);
  }

  .compare-side:not(.is-shown) {
    display: none;
  }
}
</style>
