import { readonly, reactive } from 'vue'

const state = reactive({
  blockEntry: false,
  checks: 0,
  status: 'idle' as 'idle' | 'checking' | 'allowed' | 'blocked',
})

export const runtimeLabGuard = readonly(state)

export function setRuntimeLabBlocked(blocked: boolean) {
  state.blockEntry = blocked
  if (state.status !== 'checking') state.status = 'idle'
}

/** An intentionally asynchronous, stateful guard used by the stress demo. */
export async function evaluateRuntimeLabEntry() {
  state.checks += 1
  state.status = 'checking'
  await new Promise((resolve) => window.setTimeout(resolve, 320))
  const allowed = !state.blockEntry
  state.status = allowed ? 'allowed' : 'blocked'
  return allowed
}

