import { CLASSROOM_LIMITS as L, CLASSROOM_POLL_STATES as S } from "./classroom.constants";
export type PollState = { status: (typeof S)[keyof typeof S]; delay: number };
export function createClassroomPoller<T extends { active: boolean }>(ports: {
  read: (signal: AbortSignal) => Promise<T>;
  value: (value: T) => void;
  state: (state: PollState) => void;
  timer: (callback: () => void, ms: number) => ReturnType<typeof setTimeout>;
  cancel: (timer: ReturnType<typeof setTimeout>) => void;
}) {
  let timer: ReturnType<typeof setTimeout> | undefined,
    abort: AbortController | undefined,
    generation = 0,
    running = false,
    stopped = false,
    delay: number = L.POLL_MS;
  const clear = () => {
    if (timer !== undefined) ports.cancel(timer);
    timer = undefined;
  };
  async function refresh() {
    if (!running || stopped || abort) return;
    clear();
    const token = generation;
    abort = new AbortController();
    const signal = abort.signal;
    ports.state({ status: S.LOADING, delay });
    try {
      const value = await ports.read(signal);
      if (signal.aborted || token !== generation || stopped) return;
      ports.value(value);
      delay = L.POLL_MS;
      if (!value.active) {
        running = false;
        ports.state({ status: S.STOPPED, delay: 0 });
        return;
      }
      ports.state({ status: S.LIVE, delay });
    } catch {
      if (signal.aborted || token !== generation || stopped) return;
      delay = Math.min(L.BACKOFF_MS, delay * 2);
      ports.state({ status: S.ERROR, delay });
    } finally {
      if (token === generation) {
        abort = undefined;
        if (running && !stopped)
          timer = ports.timer(() => {
            void refresh();
          }, delay);
      }
    }
  }
  return {
    start() {
      if (stopped) return;
      running = true;
      void refresh();
    },
    pause() {
      if (stopped) return;
      running = false;
      generation++;
      clear();
      abort?.abort();
      abort = undefined;
      ports.state({ status: S.PAUSED, delay: 0 });
    },
    refresh() {
      if (stopped) return;
      running = true;
      void refresh();
    },
    stop() {
      stopped = true;
      running = false;
      generation++;
      clear();
      abort?.abort();
      abort = undefined;
    },
  };
}
