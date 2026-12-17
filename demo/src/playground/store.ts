import { computed, reactive, watch } from "vue";
import { defaultConfig, presets, type TransitionConfig } from "./config";

const STORAGE_KEY = "vitrine-playground:v3";

/**
 * Copy values from `source` onto `target`, keeping only keys that exist in
 * `target` with the same type. Saved state from an older playground version
 * can therefore never introduce unknown or mistyped fields.
 */
function assignKnown(target: object, source: unknown) {
  if (!source || typeof source !== "object") return;
  const into = target as Record<string, unknown>;
  const from = source as Record<string, unknown>;
  for (const key of Object.keys(into)) {
    const current = into[key];
    const next = from[key];
    if (current && typeof current === "object") assignKnown(current, next);
    else if (typeof next === typeof current) into[key] = next;
  }
}

function load(): TransitionConfig {
  const config = defaultConfig();
  try {
    assignKnown(
      config,
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"),
    );
  } catch {
    // Corrupt or inaccessible storage: start from the defaults.
  }
  return config;
}

/** The single source of truth for the playground. Everything reads from it. */
export const config = reactive<TransitionConfig>(load());

watch(
  config,
  (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      // Storage may be full or disabled; persistence is best-effort.
    }
  },
  { deep: true },
);

export function applyPreset(id: string) {
  const preset = presets.find((candidate) => candidate.id === id);
  if (preset) assignKnown(config, structuredClone(preset.config));
}

/** The preset the current config matches exactly, if any. */
export const activePresetId = computed(() => {
  const current = JSON.stringify(config);
  return presets.find((preset) => JSON.stringify(preset.config) === current)
    ?.id;
});
