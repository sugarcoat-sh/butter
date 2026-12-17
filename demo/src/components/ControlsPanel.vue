<script setup lang="ts">
import { computed } from "vue";
import type { Edge, TransitionConfig } from "../playground/config";
import { presets } from "../playground/config";
import { backDirection, forwardDirection } from "../playground/directions";
import { activePresetId, applyPreset, config } from "../playground/store";
import ChoiceField from "./fields/ChoiceField.vue";
import FieldGroup from "./fields/FieldGroup.vue";
import RangeField from "./fields/RangeField.vue";
import GestureFields from "./GestureFields.vue";

const enterOptions: { value: Edge | "none"; label: string }[] = [
  { value: "none", label: "None" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
];

const placementOptions: {
  value: TransitionConfig["placement"];
  label: string;
}[] = [
  { value: "above", label: "Above" },
  { value: "under", label: "Under" },
];

const progressOptions: {
  value: TransitionConfig["gestures"]["progressFrom"];
  label: string;
}[] = [
  { value: "recognition", label: "Recognition" },
  { value: "pointerdown", label: "Pointer-down" },
];

const travels = computed(() => config.enterFrom !== "none");
const directions = computed(
  () =>
    `Drag ${forwardDirection(config.enterFrom)} to push, ${backDirection(config.enterFrom)} to go back.`,
);
</script>

<template>
  <div class="controls">
    <FieldGroup title="Presets">
      <div class="preset-list">
        <button
          v-for="preset in presets"
          :key="preset.id"
          type="button"
          class="preset"
          :class="{ 'is-selected': activePresetId === preset.id }"
          :title="preset.description"
          @click="applyPreset(preset.id)"
        >
          {{ preset.label }}
        </button>
      </div>
    </FieldGroup>

    <FieldGroup title="Motion">
      <ChoiceField
        v-model="config.enterFrom"
        label="Enters from"
        :options="enterOptions"
      />
      <ChoiceField
        v-model="config.placement"
        label="New screen is stacked"
        :options="placementOptions"
      />
    </FieldGroup>

    <FieldGroup
      title="Incoming screen"
      hint="Where it starts; it always ends at rest."
    >
      <RangeField
        v-model="config.target.distance"
        label="Distance"
        :min="0"
        :max="1.5"
        :disabled="!travels"
      />
      <RangeField
        v-model="config.target.scale"
        label="Scale"
        :min="0.5"
        :max="1.5"
      />
      <RangeField
        v-model="config.target.opacity"
        label="Opacity"
        :min="0"
        :max="1"
      />
      <RangeField
        v-model="config.target.radius"
        label="Corner radius"
        :min="0"
        :max="60"
        :step="1"
        unit="px"
      />
      <RangeField
        v-model="config.target.shadow"
        label="Shadow"
        :min="0"
        :max="1"
      />
    </FieldGroup>

    <FieldGroup
      title="Outgoing screen"
      hint="Where it ends; it always starts at rest."
    >
      <RangeField
        v-model="config.source.offset"
        label="Travel"
        :min="-1"
        :max="1"
        :disabled="!travels"
      />
      <RangeField
        v-model="config.source.scale"
        label="Scale"
        :min="0.5"
        :max="1.5"
      />
      <RangeField
        v-model="config.source.opacity"
        label="Opacity"
        :min="0"
        :max="1"
      />
      <RangeField
        v-model="config.source.radius"
        label="Corner radius"
        :min="0"
        :max="60"
        :step="1"
        unit="px"
      />
    </FieldGroup>

    <FieldGroup
      title="Release"
      hint="A flick at least this fast decides by its direction: forward commits, backward springs back. Slower releases commit past the distance."
    >
      <RangeField
        v-model="config.release.progress"
        label="Commit distance"
        :min="5"
        :max="95"
        :step="1"
        unit="%"
      />
      <RangeField
        v-model="config.release.velocity"
        label="Flick speed"
        :min="5"
        :max="300"
        :step="5"
        unit="%/s"
      />
    </FieldGroup>

    <FieldGroup title="Gestures" :hint="directions">
      <GestureFields kind="forward" label="Forward gesture" />
      <GestureFields kind="back" label="Back gesture" />
      <RangeField
        v-model="config.gestures.threshold"
        label="Recognition threshold"
        :min="0"
        :max="48"
        :step="1"
        unit="px"
      />
      <RangeField
        v-model="config.gestures.axisDominance"
        label="Axis dominance"
        :min="1"
        :max="3"
        :step="0.05"
      />
      <ChoiceField
        v-model="config.gestures.progressFrom"
        label="Progress measured from"
        :options="progressOptions"
      />
    </FieldGroup>
  </div>
</template>
