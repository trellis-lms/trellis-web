/**
 * local/no-capped-page-column: signed-in pages fill the content width, so a page column is not
 * centred and capped with `mx-auto` and `max-w-*`. Only full-screen surfaces are allowed to be.
 */
const CENTRED = /(^|[\s:])mx-auto($|\s)/;
const CAPPED = /(^|[\s:])max-w-(?!full|none)/;

/** Every string a className expression can contribute: literals, template parts, `cn(...)` args. */
function collectText(node, out) {
  if (!node || typeof node !== "object") return;
  if (node.type === "Literal" && typeof node.value === "string") out.push(node.value);
  else if (node.type === "TemplateElement") out.push(node.value.cooked ?? "");
  else
    for (const [key, child] of Object.entries(node)) {
      if (key === "parent" || key === "loc" || key === "range") continue;
      if (Array.isArray(child)) child.forEach((item) => collectText(item, out));
      else if (child && typeof child.type === "string") collectText(child, out);
    }
}

export default {
  meta: {
    type: "problem",
    docs: { description: "Signed-in pages fill the content width" },
    schema: [{ type: "object", properties: { allow: { type: "array", items: { type: "string" } } } }],
    messages: {
      capped: "Page columns fill the content width: drop mx-auto with max-w-* from className.",
    },
  },
  create(context) {
    const allow = context.options[0]?.allow ?? [];
    const file = context.filename.replaceAll("\\", "/");
    if (allow.some((path) => file.endsWith(path))) return {};
    return {
      JSXAttribute(node) {
        if (node.name.name !== "className") return;
        const text = [];
        collectText(node.value, text);
        const all = text.join(" ");
        if (CENTRED.test(all) && CAPPED.test(all)) context.report({ node, messageId: "capped" });
      },
    };
  },
};
