import rule from "../no-capped-page-column.mjs";
import { createRuleTester } from "./ruleTester.mjs";

const error = { messageId: "capped" };
const options = [{ allow: ["live/Projector.tsx"] }];

createRuleTester().run("no-capped-page-column", rule, {
  valid: [
    { code: `<div className="flex w-full flex-col" />` },
    { code: `<div className="mx-auto w-fit max-w-full" />` },
    { code: `<p className="max-w-prose" />` },
    { code: `<div className="mx-auto max-w-5xl" />`, filename: "live/Projector.tsx", options },
  ],
  invalid: [
    { code: `<div className="mx-auto flex w-full max-w-3xl" />`, errors: [error] },
    { code: `<div className={cn("mx-auto", "lg:max-w-5xl")} />`, errors: [error] },
  ],
});
