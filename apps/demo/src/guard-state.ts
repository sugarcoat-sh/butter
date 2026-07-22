import { readonly, reactive } from "vue";

function createGuardState() {
  return reactive({
    blockEntry: false,
    checks: 0,
    status: "idle" as "idle" | "checking" | "allowed" | "blocked",
  });
}

const storyState = createGuardState();
const labState = createGuardState();

export const storyEntryGuard = readonly(storyState);
export const runtimeLabGuard = readonly(labState);

export function setStoryEntryBlocked(blocked: boolean) {
  storyState.blockEntry = blocked;
  if (storyState.status !== "checking") storyState.status = "idle";
}

async function evaluate(state: ReturnType<typeof createGuardState>) {
  state.checks += 1;
  state.status = "checking";
  await new Promise((resolve) => window.setTimeout(resolve, 320));
  const allowed = !state.blockEntry;
  state.status = allowed ? "allowed" : "blocked";
  return allowed;
}

/** Dynamic guard used to reject a sibling that may already be cached. */
export function evaluateStoryEntry() {
  storyState.checks += 1;
  if (!storyState.blockEntry) {
    storyState.status = "allowed";
    return true;
  }
  storyState.status = "checking";
  return new Promise<boolean>((resolve) => {
    window.setTimeout(() => {
      storyState.status = "blocked";
      resolve(false);
    }, 320);
  });
}

/** Always-allowing asynchronous guard for the deeper stress-lab route. */
export function evaluateRuntimeLabEntry() {
  return evaluate(labState);
}
