import { type RefObject, useEffect } from 'react';

/**
 * The custom property on the document's root element that holds the context bar's height while the bar sticks to the
 * top of the window. It is unset otherwise. Elements that stick below the bar use it as their offset:
 * `top: var(--authoring-context-bar-height, 0px)`.
 */
export const contextBarHeightProperty = '--authoring-context-bar-height';

/** The nearest ancestor that has a layout box. Wrappers with `display: contents` have none, so they are skipped. */
const getLayoutParent = (element: HTMLElement) => {
  let parent = element.parentElement;
  while (parent && window.getComputedStyle(parent).display === 'contents') {
    parent = parent.parentElement;
  }
  return parent;
};

/**
 * Whether the bar actually sticks. The stylesheet makes it sticky on wide screens, but a sticky element cannot leave
 * its parent. If a site's layout wraps the header slots in a box that ends with the header, the bar scrolls away with
 * it. So the bar only counts as sticking when its parent extends below it, as the shell's own layout does.
 */
const isSticking = (bar: HTMLElement) => {
  if (window.getComputedStyle(bar).position !== 'sticky') {
    return false;
  }
  const parent = getLayoutParent(bar);
  return !!parent && parent.getBoundingClientRect().bottom - bar.getBoundingClientRect().bottom >= 1;
};

/**
 * Publishes the bar's height as `--authoring-context-bar-height` while the bar sticks, and keeps it current as the bar
 * and its surroundings resize. Removes it when the bar goes.
 */
export const useContextBarStickiness = (ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const bar = ref.current;
    if (!bar) {
      return undefined;
    }
    const root = document.documentElement;
    const update = () => {
      if (isSticking(bar)) {
        root.style.setProperty(contextBarHeightProperty, `${bar.getBoundingClientRect().height}px`);
      } else {
        root.style.removeProperty(contextBarHeightProperty);
      }
    };
    update();

    // Narrowing the window can unstick the bar or change its height. The bar's width follows the window's, so
    // watching the bar catches both.
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    const parent = getLayoutParent(bar);
    if (parent) {
      observer.observe(parent);
    }
    return () => {
      observer.disconnect();
      root.style.removeProperty(contextBarHeightProperty);
    };
  }, [ref]);
};

/** The height of the context bar while it sticks to the top of the window, in pixels: 0 when it does not. */
export const getContextBarStickyHeight = (): number => (
  parseFloat(document.documentElement.style.getPropertyValue(contextBarHeightProperty)) || 0
);
