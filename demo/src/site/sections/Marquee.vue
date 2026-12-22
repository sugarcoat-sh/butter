<script setup lang="ts">
const words = [
  "Edge swipes",
  "Bottom sheets",
  "Drawers",
  "Card zoom",
  "Slide to pay",
  "Pull to dismiss",
  "Nested scenes",
  "Haptics",
  "Springs",
  "Retained state",
  "Interruptible",
  "Velocity-aware",
];
</script>

<template>
  <div class="marquee" aria-hidden="true">
    <div class="marquee-track">
      <template v-for="copy in 2" :key="copy">
        <span
          v-for="word in words"
          :key="`${copy}-${word}`"
          class="marquee-item"
        >
          {{ word }}<i>✦</i>
        </span>
      </template>
    </div>
  </div>
</template>

<style scoped>
.marquee {
  position: relative;
  overflow: hidden;
  padding: 22px 0;
  border-block: 1px solid var(--line);
  mask-image: linear-gradient(
    90deg,
    transparent,
    #000 12%,
    #000 88%,
    transparent
  );
}

.marquee-track {
  display: flex;
  width: max-content;
  animation: marquee 48s linear infinite;
}

.marquee-item {
  display: flex;
  align-items: center;
  gap: 34px;
  padding-right: 34px;
  color: var(--cream-2);
  font-family: var(--display);
  font-size: 34px;
  white-space: nowrap;
}

.marquee-item:nth-child(3n + 2) {
  color: var(--butter);
  font-style: italic;
}

.marquee-item i {
  color: var(--crust);
  font-size: 16px;
  font-style: normal;
}

@keyframes marquee {
  to {
    transform: translate3d(-50%, 0, 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .marquee-track {
    animation: none;
  }
}
</style>
