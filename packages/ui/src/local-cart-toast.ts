import { watch } from "vue";
import { language, t } from "./language.ts";
export function localCartToast(root: HTMLElement) {
  const node = document.createElement("div");
  node.className = "local-cart-toast";
  node.setAttribute("role", "status");
  node.setAttribute("aria-live", "polite");
  node.hidden = true;
  root.append(node);
  let timer: ReturnType<typeof setTimeout> | undefined,
    text = "Added to cart";
  const stop = watch(language, () => {
    node.textContent = "✓ " + t(text);
  });
  return {
    show: (message = "Added to cart") => {
      text = message;
      node.textContent = "✓ " + t(text);
      node.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => {
        node.hidden = true;
      }, 2400);
    },
    dispose: () => {
      clearTimeout(timer);
      stop();
      node.remove();
    },
  };
}
