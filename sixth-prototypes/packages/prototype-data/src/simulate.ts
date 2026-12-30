/**
 * Simulated I/O so every screen can show loading, error and recovery states.
 * Faults are opt-in and deterministic: arm one with `faults.failNext(op)`.
 */

export class SimulatedFailure extends Error {
  constructor(public op: string) {
    super(`Simulated failure: ${op}`);
  }
}

const armed = new Map<string, number>();
let defaultLatency = 350;

export const faults = {
  failNext(op: string, times = 1) {
    armed.set(op, (armed.get(op) ?? 0) + times);
  },
  clear() {
    armed.clear();
  },
  pending(op: string) {
    return armed.get(op) ?? 0;
  },
  setLatency(ms: number) {
    defaultLatency = ms;
  },
  get latency() {
    return defaultLatency;
  },
};

export function simulate<T>(op: string, fn: () => T, latencyMs = defaultLatency): Promise<T> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const n = armed.get(op) ?? 0;
      if (n > 0) {
        armed.set(op, n - 1);
        reject(new SimulatedFailure(op));
        return;
      }
      try {
        resolve(fn());
      } catch (e) {
        reject(e);
      }
    }, latencyMs);
  });
}
