<script setup lang="ts">
/*
 * Decorative phone chrome around a live scene. The device is laid out at its
 * real CSS size and never scaled with a transform: a scaled ancestor would make
 * pointer distances disagree with element sizes and distort gesture progress.
 * (X-ray mode is the exception, and disables input while it is on.)
 */
withDefaults(defineProps<{ time?: string; light?: boolean }>(), {
  time: "9:41",
  light: false,
});
</script>

<template>
  <div class="phone">
    <div class="phone-screen">
      <slot />
      <div
        class="phone-status"
        :class="{ 'is-light': light }"
        aria-hidden="true"
      >
        <span class="phone-time">{{ time }}</span>
        <span class="phone-icons">
          <svg width="18" height="11" viewBox="0 0 18 11">
            <rect x="0" y="7" width="3" height="4" rx="0.8" />
            <rect x="5" y="5" width="3" height="6" rx="0.8" />
            <rect x="10" y="2.5" width="3" height="8.5" rx="0.8" />
            <rect x="15" y="0" width="3" height="11" rx="0.8" />
          </svg>
          <svg width="16" height="11" viewBox="0 0 16 11">
            <path
              d="M8 2.2c2.2 0 4.2.9 5.7 2.3l1.1-1.1A9.6 9.6 0 0 0 8 .6 9.6 9.6 0 0 0 1.2 3.4l1.1 1.1A8 8 0 0 1 8 2.2Zm0 3.1c1.4 0 2.6.5 3.5 1.4l1.1-1.1A6.5 6.5 0 0 0 8 3.7a6.5 6.5 0 0 0-4.6 1.9l1.1 1.1c.9-.9 2.1-1.4 3.5-1.4Zm0 3.1c-.6 0-1.1.2-1.4.6L8 10.4 9.4 9c-.3-.4-.8-.6-1.4-.6Z"
            />
          </svg>
          <svg width="26" height="12" viewBox="0 0 26 12">
            <rect
              x="0.5"
              y="0.5"
              width="22"
              height="11"
              rx="3.2"
              fill="none"
              stroke="currentColor"
              opacity="0.4"
            />
            <rect x="2" y="2" width="17" height="8" rx="2" />
            <rect
              x="23.6"
              y="4"
              width="1.6"
              height="4"
              rx="0.8"
              opacity="0.4"
            />
          </svg>
        </span>
      </div>
      <div class="phone-island" aria-hidden="true" />
      <div
        class="phone-home"
        :class="{ 'is-light': light }"
        aria-hidden="true"
      />
      <slot name="overlay" />
    </div>
  </div>
</template>

<style scoped>
.phone {
  --phone-w: 360px;
  --phone-h: 740px;
  position: relative;
  flex: none;
  width: min(var(--phone-w), 100vw - 40px);
  height: clamp(540px, var(--phone-h), 80svh);
  padding: 11px;
  border-radius: 58px;
  background: linear-gradient(
    145deg,
    #3b3429,
    #14110d 40%,
    #2a241b 75%,
    #4a4033
  );
  box-shadow:
    inset 0 0 0 1.5px rgb(255 236 200 / 0.18),
    inset 0 0 0 4px #0b0a08,
    0 50px 100px -30px rgb(0 0 0 / 0.8),
    0 30px 60px -40px rgb(255 190 80 / 0.25);
  user-select: none;
  -webkit-user-select: none;
}

/* Side buttons. */
.phone::before,
.phone::after {
  content: "";
  position: absolute;
  width: 3px;
  border-radius: 2px;
  background: #3a3227;
}

.phone::before {
  top: 150px;
  left: -3px;
  height: 64px;
  box-shadow: 0 84px 0 #3a3227;
}

.phone::after {
  top: 190px;
  right: -3px;
  height: 96px;
}

.phone-screen {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 47px;
  background: #000;
  /* Safe areas consumed by the simulated app screens. */
  --safe-top: 54px;
  --safe-bottom: 30px;
  /* Keep a Safari bug from leaking the rounded clip during 3D transforms. */
  transform: translateZ(0);
}

.phone-status {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 50px;
  padding: 6px 30px 0 36px;
  pointer-events: none;
  font-family:
    -apple-system, "SF Pro Text", system-ui, "Geist Variable", sans-serif;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.phone-status {
  color: #111;
  transition: color 0.3s;
}

.phone-status.is-light {
  color: #fff;
}

.phone-icons {
  display: flex;
  align-items: center;
  gap: 6px;
}

.phone-icons svg {
  fill: currentColor;
}

.phone-island {
  position: absolute;
  top: 12px;
  left: 50%;
  z-index: 51;
  width: 112px;
  height: 33px;
  border-radius: 20px;
  background: #000;
  transform: translateX(-50%);
  pointer-events: none;
}

.phone-home {
  position: absolute;
  bottom: 9px;
  left: 50%;
  z-index: 51;
  width: 128px;
  height: 5px;
  border-radius: 3px;
  /* Not mix-blend-mode: a blended child makes Safari drop the screen's rounded
     corners (https://bugs.webkit.org/show_bug.cgi?id=230636). */
  background: rgb(17 17 17 / 0.9);
  transform: translateX(-50%);
  transition: background-color 0.3s;
  pointer-events: none;
}

.phone-home.is-light {
  background: rgb(255 255 255 / 0.85);
}
</style>
