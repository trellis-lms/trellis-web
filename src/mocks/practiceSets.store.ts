import type { SelfStudyRun, SelfStudySet } from "@/entities/learning/selfStudy/selfStudy.types";

type SelfStudyData = { selfStudySets: SelfStudySet[]; selfStudyRuns: SelfStudyRun[] };

/** The sample store as the mocked practice backend sees it; the sample workspace owns the data. */
export type PracticeSampleStore<Model extends SelfStudyData = SelfStudyData> = {
  getModel: () => Model;
  commit: (model: Model) => void;
  getNow: () => string;
};

let connected: PracticeSampleStore | undefined;

/** Called by the sample workspace, whose store also feeds the mistake notebook and the start guide. */
export function connectPracticeStore<Model extends SelfStudyData>(store: PracticeSampleStore<Model>): void {
  // The handlers only ever spread the model they read, so its other parts come back unchanged.
  connected = store as unknown as PracticeSampleStore;
}

export const practiceStore = () => connected;
