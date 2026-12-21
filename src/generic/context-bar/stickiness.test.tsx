import { useRef } from 'react';

import { initializeMocks, render, waitFor } from '@src/testUtils';

import { contextBarHeightProperty, getContextBarStickyHeight, useContextBarStickiness } from './stickiness';

const Bar = () => {
  const ref = useRef<HTMLElement>(null);
  useContextBarStickiness(ref);
  return <nav ref={ref} id="bar" />;
};

/**
 * Renders a page column holding the shell's wrapper around its header slots, with the bar inside the wrapper.
 * `bottoms` sets each element's bottom edge by `id`. The bar is 50px high.
 */
const renderBar = ({ position, wrapperDisplay, bottoms }: {
  position: string;
  wrapperDisplay: string;
  bottoms: Record<string, number>;
}) => {
  jest.mocked(window.getComputedStyle).mockImplementation((element: Element) =>
    ({
      position: element.id === 'bar' ? position : 'static',
      display: element.id === 'wrapper' ? wrapperDisplay : 'block',
      getPropertyValue: jest.fn(),
    }) as unknown as CSSStyleDeclaration
  );
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function getRect(this: HTMLElement) {
    const bottom = bottoms[this.id] ?? 0;
    return { bottom, height: this.id === 'bar' ? 50 : bottom } as DOMRect;
  });
  return render(
    <div id="page">
      <div id="wrapper">
        <header />
        <Bar />
      </div>
      <main />
    </div>,
  );
};

const publishedHeight = () => document.documentElement.style.getPropertyValue(contextBarHeightProperty);

beforeEach(() => {
  initializeMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('the context bar\'s stickiness', () => {
  it('publishes nothing where the shell\'s header box ends with the bar', async () => {
    renderBar({ position: 'sticky', wrapperDisplay: 'block', bottoms: { bar: 115, wrapper: 115, page: 2000 } });

    await waitFor(() => expect(window.getComputedStyle).toHaveBeenCalledWith(document.getElementById('bar')));
    expect(publishedHeight()).toBe('');
    expect(getContextBarStickyHeight()).toBe(0);
  });

  it('publishes the bar\'s height where the shell\'s header box makes room for it to stick', async () => {
    renderBar({ position: 'sticky', wrapperDisplay: 'contents', bottoms: { bar: 115, page: 2000 } });

    await waitFor(() => expect(publishedHeight()).toBe('50px'));
    expect(getContextBarStickyHeight()).toBe(50);
  });

  it('publishes nothing where the bar is not sticky, on narrow screens', async () => {
    renderBar({ position: 'static', wrapperDisplay: 'contents', bottoms: { bar: 115, page: 2000 } });

    await waitFor(() => expect(window.getComputedStyle).toHaveBeenCalledWith(document.getElementById('bar')));
    expect(publishedHeight()).toBe('');
  });

  it('takes the height back when the bar goes', async () => {
    const { unmount } = renderBar({
      position: 'sticky',
      wrapperDisplay: 'contents',
      bottoms: { bar: 115, page: 2000 },
    });
    await waitFor(() => expect(publishedHeight()).toBe('50px'));

    unmount();
    expect(publishedHeight()).toBe('');
  });
});
