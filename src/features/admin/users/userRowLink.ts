import type { TablePlugin } from "@astryxdesign/core/Table";

/** Controls inside a row that handle their own click, so the row must not navigate as well. */
const INTERACTIVE_SELECTOR = "a, button, [role='menuitem']";

/**
 * Makes a whole table row open its record. The name cell still holds a real link, so keyboard and
 * assistive technology reach it; the row click is the pointer shortcut the Astryx table lacks.
 */
export function userRowLink<T extends Record<string, unknown>>(open: (item: T) => void): TablePlugin<T> {
  return {
    rowModel: "flat",
    transformBodyRow: (props, item) => ({
      ...props,
      htmlProps: {
        ...props.htmlProps,
        className: "cursor-pointer",
        onClick: (event) => {
          if (event.target instanceof Element && event.target.closest(INTERACTIVE_SELECTOR)) return;
          open(item);
        },
      },
    }),
  };
}
