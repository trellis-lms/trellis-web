/** Which recorded steps each caption covers. The captions are `onboarding.video.teacher.captions`. */
export const GROUPS = {
  create: { seconds: 4.6, steps: ["class", "className", "classSave"] },
  invite: { seconds: 4.0, steps: ["invite", "inviteShare"] },
  write: { seconds: 5.2, steps: ["examTitle", "examText"] },
  save: { seconds: 3.8, steps: ["examContinue", "examSave"] },
  assign: { seconds: 4.8, steps: ["assign", "assignClass", "assignNow"] },
  handIns: { seconds: 3.6, steps: ["handIns"] },
  mark: { seconds: 5.4, steps: ["score", "comment", "saveScore"] },
  release: { seconds: 3.8, steps: ["release", "releaseConfirm"] },
  released: { seconds: 3.6, steps: ["released"] },
};
