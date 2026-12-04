import path from "node:path";

export default {
  meta: {
    type: "problem",
    docs: { description: "Keep multi-capability source roots grouped by responsibility" },
    schema: [
      {
        type: "object",
        properties: {
          roots: {
            type: "array",
            items: {
              type: "object",
              properties: {
                path: { type: "string" },
                allow: { type: "array", items: { type: "string" } },
              },
              required: ["path"],
              additionalProperties: false,
            },
          },
        },
        required: ["roots"],
        additionalProperties: false,
      },
    ],
    messages: {
      capabilityFolder:
        "Place {{file}} in its capability subfolder under {{root}}. Keep related types, fixtures and transitions together; do not add a root forwarding/barrel file.",
    },
  },
  create(context) {
    const filename = path.resolve(context.filename);
    const folder = path.dirname(filename);
    const root = (context.options[0]?.roots ?? []).find(
      (candidate) => path.resolve(context.cwd, candidate.path) === folder,
    );
    if (!root || (root.allow ?? []).includes(path.basename(filename))) return {};
    return {
      Program(node) {
        context.report({
          node,
          messageId: "capabilityFolder",
          data: { file: path.basename(filename), root: root.path },
        });
      },
    };
  },
};
