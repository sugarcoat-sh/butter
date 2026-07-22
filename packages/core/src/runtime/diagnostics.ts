import type {
  NativeDiagnosticEvent,
  NativeDiagnosticEventType,
} from "../types";
import { monotonicNow } from "./route-entry";

type DiagnosticListener = (event: NativeDiagnosticEvent) => void;
type DiagnosticPayload = Omit<NativeDiagnosticEvent, "type" | "timestamp">;

export class DiagnosticChannel {
  private readonly listeners = new Set<DiagnosticListener>();

  subscribe(listener: DiagnosticListener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  emit(type: NativeDiagnosticEventType, event: DiagnosticPayload = {}) {
    if (!this.listeners.size) return;
    const diagnostic = { type, timestamp: monotonicNow(), ...event };
    for (const listener of this.listeners) listener(diagnostic);
  }
}
