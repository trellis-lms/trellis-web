export async function grade({ teacher, teaching, button, go, roundPath }) {
  await teaching.click(teacher, "rowActions", button(teacher, "Actions for Lucas Martin"));
  await teaching.click(teacher, "mark", teacher.getByText("Mark", { exact: true }));
  await teacher.waitForURL(/papers/);
  await teaching.type(teacher, "score", teacher.getByRole("textbox", { name: "Score" }), "3", 1);
  await teaching.type(
    teacher,
    "comment",
    teacher.getByRole("textbox", { name: /Comment for the student/ }),
    "Clear sentences. Well done!",
    4,
  );
  await teaching.click(teacher, "saveScore", button(teacher, "Save score"));
  await teacher.waitForTimeout(2000);
  await go(teacher, roundPath);
  await teacher.waitForTimeout(1500);
  await teaching.click(teacher, "release", button(teacher, /Release results/));
  const confirm = teacher.getByRole("alertdialog").or(teacher.getByRole("dialog")).first();
  await confirm.waitFor();
  await teaching.click(teacher, "releaseConfirm", confirm.getByRole("button", { name: /Release/ }).first());
  await teacher.waitForTimeout(1500);
  await teacher
    .getByRole("button", { name: "Dismiss" })
    .click()
    .catch(() => {});
  await teaching.show(teacher, "released", teacher.getByText("10/10").filter({ visible: true }).first());
}
