import rule from "../no-container-width-classname.mjs";
import { createRuleTester } from "./ruleTester.mjs";

const error = { messageId: "widthClass" };

createRuleTester().run("no-container-width-classname", rule, {
  valid: [
    { code: `<Container width="full" className="py-8" />` },
    { code: `<PageShell width="narrow" className={cn("py-8", extra)} />` },
    { code: `<div className="max-w-full" />` },
    { code: `<Container className="max-wide-ish py-2" />` },
  ],
  invalid: [
    { code: `<Container className="max-w-full" />`, errors: [error] },
    { code: `<Container className="py-2 lg:max-w-full" />`, errors: [error] },
    { code: `<PageShell className={cn("py-2", "xl:max-w-9/12")} />`, errors: [error] },
    { code: "<PageShell className={`py-2 max-w-5xl ${extra}`} />", errors: [error] },
  ],
});
