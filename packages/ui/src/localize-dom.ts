import { t } from "./language.ts";
/** Translate UI template text, preserving the English source across language switches. */
export function domLocalizer(root: HTMLElement) {
  const originals = new WeakMap<Node, { source: string; rendered: string }>(),
    attributes = new WeakMap<
      Element,
      Map<string, { source: string; rendered: string }>
    >();
  return () => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text,
        parent = node.parentElement;
      if (
        !parent ||
        parent.closest(
          'style,script,[translate="no"],[data-name],[data-products],[data-description],[data-price],[data-thumbnail]',
        )
      )
        continue;
      const old = originals.get(node),
        source = old && old.rendered === node.data ? old.source : node.data;
      const rendered = t(source);
      originals.set(node, { source, rendered });
      if (rendered !== node.data) node.data = rendered;
    }
    for (const el of root.querySelectorAll("*")) {
      if (el.closest('[translate="no"],[data-products]')) continue;
      const map = attributes.get(el) ?? new Map();
      attributes.set(el, map);
      for (const attr of ["aria-label", "title", "placeholder"]) {
        const value = el.getAttribute(attr);
        if (value === null) continue;
        const old = map.get(attr),
          source = old?.rendered === value ? old.source : value,
          rendered = t(source);
        map.set(attr, { source, rendered });
        if (value !== rendered) el.setAttribute(attr, rendered);
      }
    }
  };
}
