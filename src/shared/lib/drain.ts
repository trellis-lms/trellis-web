// On globalThis: instrumentation and the route handlers are separate bundles with their own modules.
const DRAINING = Symbol.for("trellis.web.draining");

type DrainState = { [DRAINING]?: boolean };

export function startDraining(): void {
  (globalThis as DrainState)[DRAINING] = true;
}

export function isDraining(): boolean {
  return (globalThis as DrainState)[DRAINING] === true;
}
