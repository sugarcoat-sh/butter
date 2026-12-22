<script setup lang="ts">
import CodeBlock from "../components/CodeBlock.vue";
import { links } from "../links";

const platforms = [
  {
    name: "Installed PWAs",
    body: "Standalone apps have no back button. Map Android's system back to the scene with CloseWatcher and the swipe backs out of a sheet instead of out of your app.",
  },
  {
    name: "Capacitor",
    body: "onArm, onDisarm and onCommit run inside the pointer event, exactly where Haptics.impact() needs to be called.",
  },
  {
    name: "Mobile Safari",
    body: "Edge zones accept clamp() and percentages, so back gestures can start just inside the edge iOS reserves for itself.",
  },
  {
    name: "Electron & desktop",
    body: "Mouse and pen are first-class pointers. Trackpad drags, abandoned presses and lost capture all cancel cleanly.",
  },
];

const haptics = `import { Haptics, ImpactStyle } from "@capacitor/haptics";

const archive = gesture.to
  .left()
  .navigate(() => forward(originView(Archive)))
  .onArm(() => Haptics.impact({ style: ImpactStyle.Light }))
  .onCommit(() => Haptics.impact({ style: ImpactStyle.Medium }))
  .animate(slideLeft);`;
</script>

<template>
  <section id="platforms" class="section platforms">
    <div class="page platforms-grid">
      <div class="platforms-copy">
        <header v-reveal class="section-head">
          <span class="eyebrow">06 — Platforms</span>
          <h2 class="display">
            Made for apps that <em>live</em> in a browser.
          </h2>
        </header>
        <ul class="platforms-list">
          <li
            v-for="(platform, index) in platforms"
            :key="platform.name"
            v-reveal="index * 70"
          >
            <h3>{{ platform.name }}</h3>
            <p>{{ platform.body }}</p>
          </li>
        </ul>
      </div>
      <div class="platforms-side">
        <div v-reveal>
          <CodeBlock :code="haptics" title="haptics.ts" />
        </div>
        <a v-reveal="80" class="skill" :href="links.skill">
          <span class="skill-icon" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path
                d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"
              />
              <circle cx="12" cy="12" r="3.2" />
            </svg>
          </span>
          <span>
            <strong>Your coding agent already knows it.</strong>
            The repository ships an agent skill that teaches the scene model,
            the gesture builder and the pitfalls, so generated code uses Butter
            the way it's meant to be used.
          </span>
          <span class="skill-arrow" aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.platforms {
  border-top: 1px solid var(--line);
}

.platforms-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(40px, 6vw, 96px);
  align-items: start;
}

.platforms-copy h2 {
  font-size: clamp(44px, 5.4vw, 76px);
}

.platforms-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px 28px;
  margin-top: 56px;
}

.platforms-list h3 {
  margin-bottom: 8px;
  font-size: 17px;
  font-weight: 600;
}

.platforms-list h3::before {
  content: "";
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 10px;
  border-radius: 2px;
  background: var(--butter);
  vertical-align: 2px;
}

.platforms-list p {
  color: var(--cream-2);
  font-size: 15px;
}

.platforms-side {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-top: 20px;
}

.skill {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 22px;
  border: 1px solid var(--line-strong);
  border-radius: 18px;
  background: linear-gradient(120deg, rgb(255 214 90 / 0.08), transparent 60%);
  color: var(--cream-2);
  font-size: 15px;
  text-decoration: none;
  transition: border-color 0.3s;
}

.skill:hover {
  border-color: rgb(255 214 90 / 0.45);
}

.skill strong {
  display: block;
  margin-bottom: 4px;
  color: var(--cream);
  font-size: 17px;
}

.skill-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--butter);
  color: var(--ink);
}

.skill-arrow {
  align-self: center;
  color: var(--butter);
  font-size: 20px;
  transition: transform 0.4s var(--spring);
}

.skill:hover .skill-arrow {
  transform: translateX(4px);
}

@media (max-width: 1000px) {
  .platforms-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .platforms-list {
    grid-template-columns: 1fr;
  }
}
</style>
