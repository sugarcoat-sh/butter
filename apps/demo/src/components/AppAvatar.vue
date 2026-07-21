<script setup lang="ts">
import type { Person } from '../data'

defineProps<{ person: Person; size?: 'sm' | 'md' | 'lg' | 'xl' }>()
</script>

<template>
  <span class="avatar" :class="`avatar--${size ?? 'md'}`" :style="{ '--avatar-color': person.color }" :aria-label="person.name">
    <span>{{ person.name.split(' ').map((part) => part[0]).join('') }}</span>
    <i v-if="person.online" aria-label="Online" />
  </span>
</template>
