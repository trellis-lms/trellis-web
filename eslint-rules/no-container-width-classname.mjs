/**
 * local/no-container-width-classname: the width of `Container` and `PageShell` is chosen with
 * their `width` prop, never with a `max-w-*` class. `Container` already sets `lg:max-w-*`, and
 * tailwind-merge keeps classes of different breakpoints apart, so `max-w-full` in `className`
 * silently loses to it at `lg` and up.
 */
const GUARDED = new Set(["Container", "PageShell"]);
const WIDTH_CLASS = /(^|[\s:])max-w-/;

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
    docs: { description: "Width of Container and PageShell comes from the width prop" },
    schema: [],
    messages: {
      widthClass:
        'Do not pass max-w-* in className to {{name}}: it cannot override the breakpoint class the component sets. Use width="default | full | narrow".',
    },
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier" || !GUARDED.has(node.name.name)) return;
        for (const attribute of node.attributes) {
          if (attribute.type !== "JSXAttribute" || attribute.name.name !== "className") continue;
          const text = [];
          collectText(attribute.value, text);
          if (text.some((value) => WIDTH_CLASS.test(value))) {
            context.report({ node: attribute, messageId: "widthClass", data: { name: node.name.name } });
          }
        }
      },
    };
  },
};
