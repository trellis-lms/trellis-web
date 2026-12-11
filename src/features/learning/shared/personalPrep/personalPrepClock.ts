/** One injected browser clock drives personal planning, runtime deadlines and recall; demo overrides stay session-local. */
export function createPersonalPrepClock() {
  let override: string | null = null,
    revision = 0;
  const listeners = new Set<() => void>();
  return {
    getNow: () => override ?? new Date().toISOString(),
    getOverride: () => override,
    snapshot: () => revision,
    serverSnapshot: () => 0,
    subscribe: (notify: () => void) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    set: (value: string | null) => {
      if (value !== null && !Number.isFinite(Date.parse(value))) return;
      override = value;
      revision += 1;
      listeners.forEach((notify) => notify());
    },
  };
}
