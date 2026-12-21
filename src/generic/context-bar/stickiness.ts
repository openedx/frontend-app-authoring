import { type RefObject, useEffect } from 'react';

/**
 * The custom property, on the document's root element, that holds the context bar's height while it sticks to the top
 * of the window. Unset otherwise. Things that stick under it offset themselves by it:
 * `top: var(--authoring-context-bar-height, 0px)`.
 */
export const contextBarHeightProperty = '--authoring-context-bar-height';

/** The nearest ancestor whose box lays the bar out: wrappers with `display: contents` have none. */
const getLayoutParent = (element: HTMLElement) => {
  let parent = element.parentElement;
  while (parent && window.getComputedStyle(parent).display === 'contents') {
    parent = parent.parentElement;
  }
  return parent;
};

/**
 * Whether the bar sticks. Its stylesheet makes it sticky on wide screens, but a sticky element cannot leave its
 * parent: while the shell wraps its header slots in a box that ends where the header does, the bar scrolls away with
 * the header. It sticks once that box makes room for it, as it does when the wrapper takes no box of its own.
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

    // A narrow window unsticks the bar, and changes its height: the bar resizes with the window.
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
