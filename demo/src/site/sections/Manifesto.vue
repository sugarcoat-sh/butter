<script setup lang="ts">
const pillars = [
  {
    title: "Component-owned",
    body: "The view that receives the gesture is the origin. It declares what opens, how it moves, and where the touch may begin. There is no coordinator to ask.",
  },
  {
    title: "Retained by default",
    body: "Every view you push stays mounted until it's popped. Scroll offsets, half-typed text and component state survive, with no KeepAlive and no cache to manage.",
  },
  {
    title: "Frames that compose",
    body: "Overlapping transitions compose like nested coordinate frames. Start the next one while the last is still springing and nothing jumps.",
  },
];
</script>

<template>
  <section class="manifesto">
    <div class="page">
      <p v-reveal class="manifesto-kicker">The idea</p>
      <h2 v-reveal="60" class="display manifesto-title">
        Routers were built for <s>documents</s>.
        <span>Apps are made of <em>gestures.</em></span>
      </h2>
      <p v-reveal="120" class="manifesto-lede">
        Butter has no route table, no URL matching and no global “current view”.
        A mounted component opens the next component from where it stands, with
        the gesture it owns.
      </p>
      <div class="manifesto-grid">
        <article
          v-for="(pillar, index) in pillars"
          :key="pillar.title"
          v-reveal="index * 90"
        >
          <span class="manifesto-num">0{{ index + 1 }}</span>
          <h3>{{ pillar.title }}</h3>
          <p>{{ pillar.body }}</p>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.manifesto {
  position: relative;
  padding: clamp(96px, 12vw, 160px) 0;
  overflow: hidden;
  background:
    radial-gradient(60% 80% at 85% 0%, #ffe9a3, transparent 60%),
    radial-gradient(50% 70% at 0% 100%, #f7b93a, transparent 60%), var(--butter);
  color: var(--ink);
}

.manifesto::before {
  /* Pressed-butter ridges. */
  content: "";
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    -12deg,
    transparent 0 46px,
    rgb(255 255 255 / 0.16) 46px 48px,
    transparent 48px 96px
  );
  mask-image: linear-gradient(180deg, #000, transparent 70%);
  pointer-events: none;
}

.manifesto .page {
  position: relative;
}

.manifesto-kicker {
  margin-bottom: 26px;
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.manifesto-title {
  max-width: 1100px;
  font-size: clamp(48px, 7.4vw, 112px);
  line-height: 0.98;
}

.manifesto-title s {
  text-decoration-thickness: 0.06em;
  text-decoration-color: var(--toast);
  opacity: 0.55;
}

.manifesto-title span {
  display: block;
}

.manifesto-title em {
  color: var(--ink);
  font-style: italic;
}

.manifesto-lede {
  max-width: 620px;
  margin-top: 34px;
  font-size: clamp(18px, 1.6vw, 21px);
  line-height: 1.55;
  color: rgb(14 12 9 / 0.78);
}

.manifesto-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-top: 80px;
}

.manifesto-grid article {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 28px;
  border: 1px solid rgb(14 12 9 / 0.12);
  border-radius: var(--radius);
  background: rgb(255 250 235 / 0.42);
  backdrop-filter: blur(6px);
}

.manifesto-num {
  font-family: var(--mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--crust);
}

.manifesto-grid h3 {
  font-family: var(--display);
  font-size: 34px;
  font-weight: 400;
  line-height: 1;
}

.manifesto-grid p {
  color: rgb(14 12 9 / 0.72);
  font-size: 15px;
}

@media (max-width: 900px) {
  .manifesto-grid {
    grid-template-columns: 1fr;
  }
}
</style>
