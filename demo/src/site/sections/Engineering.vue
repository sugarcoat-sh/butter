<script setup lang="ts">
import { links } from "../links";

const stats = [
  {
    value: "~12",
    unit: "kB",
    label:
      "The whole library, gzipped. Import only a fade and it tree-shakes to under half a kilobyte.",
  },
  {
    value: "1",
    unit: "peer",
    label:
      "Vue 3.5. No router, no animation runtime, no gesture library underneath.",
  },
  {
    value: "≤20",
    unit: "ms",
    label:
      "p95 frame time while a finger drags, asserted in real Chromium with emulated touch.",
  },
  {
    value: "60",
    unit: "seeds",
    label:
      "Random operation sequences and pointer streams per run, with invariants checked after every step.",
  },
];

const cards = [
  {
    title: "Composited, not computed",
    body: "Effects collapse into one transform and one opacity per view. The browser moves layers on the compositor and never touches layout mid-gesture.",
    tag: "transform · opacity",
  },
  {
    title: "Flat by design",
    body: "Every view lives in one stable host directly under the scene. The transition graph changes; the VNodes never move, so Vue never remounts.",
    tag: "no reparenting",
  },
  {
    title: "Decided at release",
    body: "Commit or cancel is chosen synchronously at pointer-up. The spring keeps going, and the next gesture can start on top of it immediately.",
    tag: "interruptible",
  },
  {
    title: "Honest velocity",
    body: "Release velocity is the trend of the last 100 ms of samples. A finger that stops before lifting doesn't flick, and uneven touch timing doesn't lie.",
    tag: "100 ms window",
  },
  {
    title: "Scrolling stays native",
    body: "Each gesture host derives a touch-action that leaves every unneeded pan to the browser. Scrolling never waits for JavaScript.",
    tag: "touch-action",
  },
  {
    title: "Accessible by default",
    body: "Parked views are inert and aria-hidden, focus leaves views that lose interactivity, and reduced-motion settles instantly.",
    tag: "inert · reduced motion",
  },
];
</script>

<template>
  <section id="engineering" class="section engineering">
    <div class="page">
      <header v-reveal class="section-head">
        <span class="eyebrow">05 — Under the hood</span>
        <h2 class="display">Smooth is an <em>engineering</em> problem.</h2>
        <p class="lede">
          Native feel isn't a curve you pick in a stylesheet. It's an input
          model, a compositing model and a lot of testing. Here's what's
          underneath, and how we check it.
        </p>
      </header>

      <dl class="stats">
        <div
          v-for="(stat, index) in stats"
          :key="stat.label"
          v-reveal="index * 80"
          class="stat"
        >
          <dt class="display">
            {{ stat.value }}<span>{{ stat.unit }}</span>
          </dt>
          <dd>{{ stat.label }}</dd>
        </div>
      </dl>

      <div class="cards">
        <article
          v-for="(card, index) in cards"
          :key="card.title"
          v-reveal="(index % 3) * 80"
          class="card"
        >
          <code>{{ card.tag }}</code>
          <h3>{{ card.title }}</h3>
          <p>{{ card.body }}</p>
        </article>
      </div>

      <p v-reveal class="engineering-more">
        Read the <a :href="links.architecture">architecture notes</a> or the
        <a :href="links.feelTests">real-browser feel tests</a>.
      </p>
    </div>
  </section>
</template>

<style scoped>
.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin: 80px 0 0;
  border-block: 1px solid var(--line);
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 36px 28px 36px 0;
}

.stat + .stat {
  padding-left: 28px;
  border-left: 1px solid var(--line);
}

.stat dt {
  color: var(--butter);
  font-size: clamp(64px, 7vw, 104px);
  line-height: 0.9;
}

.stat dt span {
  margin-left: 6px;
  color: var(--cream-3);
  font-family: var(--sans);
  font-size: 18px;
  letter-spacing: 0;
}

.stat dd {
  margin: 0;
  color: var(--cream-2);
  font-size: 15px;
}

.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-top: 56px;
}

.card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 28px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: linear-gradient(
    160deg,
    rgb(255 255 255 / 0.035),
    transparent 60%
  );
  transition:
    border-color 0.3s,
    transform 0.5s var(--spring);
}

.card::before {
  content: "";
  position: absolute;
  inset: -1px;
  background: radial-gradient(
    60% 50% at 0% 0%,
    rgb(255 214 90 / 0.12),
    transparent 70%
  );
  opacity: 0;
  transition: opacity 0.4s;
  pointer-events: none;
}

.card:hover {
  border-color: rgb(255 214 90 / 0.3);
  transform: translateY(-4px);
}

.card:hover::before {
  opacity: 1;
}

.card code {
  align-self: flex-start;
  padding: 3px 9px;
  border-radius: 6px;
  background: rgb(255 214 90 / 0.1);
  color: var(--butter);
  font-family: var(--mono);
  font-size: 11px;
}

.card h3 {
  font-family: var(--display);
  font-size: 32px;
  font-weight: 400;
  line-height: 1.05;
}

.card p {
  color: var(--cream-2);
  font-size: 15px;
}

.engineering-more {
  margin-top: 40px;
  color: var(--cream-3);
}

.engineering-more a {
  color: var(--cream);
  text-decoration-color: var(--butter);
  text-underline-offset: 4px;
}

@media (max-width: 1000px) {
  .stats {
    grid-template-columns: 1fr 1fr;
  }

  .stat:nth-child(3) {
    padding-left: 0;
    border-left: 0;
  }

  .stat:nth-child(n + 3) {
    border-top: 1px solid var(--line);
  }

  .cards {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 640px) {
  .stats,
  .cards {
    grid-template-columns: 1fr;
  }

  .stat + .stat {
    padding-left: 0;
    border-left: 0;
    border-top: 1px solid var(--line);
  }
}
</style>
