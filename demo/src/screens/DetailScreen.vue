<script setup lang="ts">
import { computed, ref } from "vue";
import { OriginGestureSurface } from "@sugarcoat.sh/butter";
import { useScreenNavigation } from "../playground/navigation";
import { itemAt } from "./data";
import { detailView } from "./views";

const props = defineProps<{ index: number; depth: number }>();

const item = computed(() => itemAt(props.index));
const next = () => detailView(props.index + 1, props.depth + 1);
const { canGoBack, gestures, push, pop } = useScreenNavigation(next);

// Local state survives while this screen is retained in history.
const likes = ref(0);
</script>

<template>
  <OriginGestureSurface
    as="main"
    class="screen screen--detail"
    :style="{ '--hue': item.hue }"
    :gestures="gestures"
  >
    <nav class="screen-nav">
      <button v-if="canGoBack" type="button" class="nav-back" @click="pop()">
        ‹ Back
      </button>
      <span class="nav-depth">Depth {{ depth }}</span>
    </nav>
    <div class="detail-hero">
      <h1>{{ item.title }}</h1>
      <p>{{ item.subtitle }}</p>
    </div>
    <div class="detail-body">
      <p>
        Drag back to return. The previous screen is still mounted, so its scroll
        position and state come back exactly as you left them.
      </p>
      <div class="detail-actions">
        <button type="button" class="button" @click="likes++">
          ♥ {{ likes }}
        </button>
        <button type="button" class="button button--primary" @click="push()">
          Next: {{ itemAt(index + 1).title }}
        </button>
      </div>
    </div>
  </OriginGestureSurface>
</template>
