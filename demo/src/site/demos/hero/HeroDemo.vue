<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { OriginScene, createOriginScene } from "@sugarcoat.sh/butter";
import Phone from "../../components/Phone.vue";
import { useInView } from "../../lib/inView";
import { createGhost } from "../kit/ghost";
import { homeView } from "../kit/views";
import { playHero } from "./script";
import Telemetry from "./Telemetry.vue";

const scene = createOriginScene({ initial: homeView() });

const stage = ref<HTMLElement | null>(null);
const screen = ref<HTMLElement | null>(null);
const inView = useInView(stage);
const driver = ref<"ghost" | "you">("ghost");

/** Resolves when the phone is on screen and the tab is in the foreground. */
function whenVisible() {
  return new Promise<void>((resolve) => {
    const ready = () => inView.value && document.visibilityState === "visible";
    if (ready()) return resolve();
    const stopWatch = watch(inView, () => {
      if (!ready()) return;
      stopWatch();
      document.removeEventListener("visibilitychange", onVisibility);
      resolve();
    });
    const onVisibility = () => {
      if (!ready()) return;
      stopWatch();
      document.removeEventListener("visibilitychange", onVisibility);
      resolve();
    };
    document.addEventListener("visibilitychange", onVisibility);
  });
}

const ghost = createGhost({ scene, screen: () => screen.value });

function takeOver() {
  if (driver.value === "you") return;
  driver.value = "you";
  ghost.stop();
}

onMounted(() => void playHero(ghost, whenVisible));
onBeforeUnmount(() => ghost.stop());
</script>

<template>
  <div ref="stage" class="hero-stage">
    <div class="hero-glow" aria-hidden="true" />
    <svg class="hero-rings" viewBox="0 0 800 800" aria-hidden="true">
      <circle
        v-for="r in [180, 250, 320, 390]"
        :key="r"
        cx="400"
        cy="400"
        :r="r"
      />
    </svg>

    <div class="hero-phone" @pointerdown.capture="takeOver">
      <Phone>
        <div ref="screen" class="hero-screen">
          <OriginScene :scene="scene" />
        </div>
        <template #overlay>
          <div
            class="finger"
            :class="{
              'is-visible': ghost.finger.visible,
              'is-pressed': ghost.finger.pressed,
            }"
            :style="{
              transform: `translate3d(${ghost.finger.x}px, ${ghost.finger.y}px, 0)`,
            }"
            aria-hidden="true"
          >
            <i />
          </div>
        </template>
      </Phone>
    </div>

    <Telemetry class="hero-hud" :scene="scene" :driver="driver" />

    <div
      class="hero-hint"
      :class="{ 'is-gone': driver === 'you' }"
      aria-hidden="true"
    >
      <span>It's real. Grab it.</span>
      <svg width="54" height="40" viewBox="0 0 54 40">
        <path
          d="M2 6c18-6 38 2 46 26m0 0-8-5m8 5 3-9"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.hero-stage {
  position: relative;
  display: grid;
  place-items: center;
  padding: 24px 0;
}

.hero-glow {
  position: absolute;
  inset: 8% -10% 0;
  z-index: -1;
  background:
    radial-gradient(
      40% 36% at 50% 46%,
      rgb(255 205 80 / 0.34),
      transparent 70%
    ),
    radial-gradient(30% 30% at 64% 70%, rgb(255 122 69 / 0.22), transparent 70%);
  filter: blur(20px);
  pointer-events: none;
}

.hero-rings {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: -1;
  width: 900px;
  height: 900px;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.hero-rings circle {
  fill: none;
  stroke: rgb(255 236 200 / 0.07);
  stroke-dasharray: 2 6;
}

.hero-screen {
  width: 100%;
  height: 100%;
}

.hero-screen :deep(.butter-scene) {
  background: #000;
}

.hero-hud {
  position: absolute;
  bottom: 10%;
  left: max(-40px, 50% - 380px);
  z-index: 2;
}

.hero-hint {
  position: absolute;
  top: 3%;
  right: max(-70px, 50% - 360px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  color: var(--butter);
  font-family: var(--display);
  font-size: 26px;
  font-style: italic;
  line-height: 1;
  transform: rotate(4deg);
  transition:
    opacity 0.5s,
    transform 0.6s var(--ease-out);
  pointer-events: none;
}

.hero-hint svg {
  margin-left: 26px;
  transform: scaleX(-1) rotate(10deg);
}

.hero-hint.is-gone {
  opacity: 0;
  transform: rotate(4deg) translateY(-10px);
}

/* Ghost finger ------------------------------------------------------------- */

.finger {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 60;
  pointer-events: none;
  will-change: transform;
}

.finger i {
  position: absolute;
  top: -22px;
  left: -22px;
  width: 44px;
  height: 44px;
  border: 2px solid rgb(255 255 255 / 0.9);
  border-radius: 50%;
  background: rgb(255 255 255 / 0.28);
  box-shadow:
    0 0 0 6px rgb(255 214 90 / 0.18),
    0 8px 24px rgb(0 0 0 / 0.3);
  opacity: 0;
  transform: scale(1.5);
  transition:
    opacity 0.25s,
    transform 0.3s var(--ease-out);
  backdrop-filter: blur(2px);
}

.finger.is-visible i {
  opacity: 1;
  transform: scale(1.12);
}

.finger.is-visible.is-pressed i {
  transform: scale(0.86);
  background: rgb(255 255 255 / 0.42);
}

@media (max-width: 1200px) {
  .hero-hint {
    display: none;
  }
}

@media (max-width: 1100px) {
  .hero-hud {
    left: max(0px, 50% - 330px);
    bottom: 4%;
  }
}

@media (max-width: 760px) {
  .hero-stage {
    padding-bottom: 0;
  }

  .hero-hud {
    position: relative;
    bottom: auto;
    left: auto;
    margin-top: 18px;
  }

  .hero-hint {
    display: none;
  }
}
</style>
