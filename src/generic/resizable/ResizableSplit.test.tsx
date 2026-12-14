import { act, fireEvent, initializeMocks, render, screen, userEvent } from '@src/testUtils';
import {
  clampShare,
  ResizableSplit,
  sanitizeShare,
  type ResizableSplitProps,
} from './ResizableSplit';

// jsdom 20 has no PointerEvent, so Testing Library would build a plain Event and drop `clientY`.
class PointerEventPolyfill extends MouseEvent {
  pointerId: number;

  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
  }
}
const originalPointerEvent = (window as any).PointerEvent;
const originalSetPointerCapture = Element.prototype.setPointerCapture;
const originalReleasePointerCapture = Element.prototype.releasePointerCapture;

const resizeCallbacks = new Map<Element, ResizeObserverCallback>();
const originalResizeObserver = window.ResizeObserver;
let clientHeightSpy: jest.SpyInstance;

const measure = (container: HTMLElement) => {
  const root = container.querySelector('.resizable-split')!;
  act(() => resizeCallbacks.get(root)!([], {} as ResizeObserver));
};

const drag = (bar: HTMLElement, startY: number, endY: number) => {
  fireEvent.pointerDown(bar, { clientY: startY, pointerId: 1, button: 0 });
  fireEvent.pointerMove(bar, { clientY: endY, pointerId: 1 });
  fireEvent.pointerUp(bar, { pointerId: 1 });
};

const startDrag = (bar: HTMLElement, startY: number, endY: number) => {
  fireEvent.pointerDown(bar, { clientY: startY, pointerId: 1, button: 0 });
  fireEvent.pointerMove(bar, { clientY: endY, pointerId: 1 });
};

const renderSplit = (props: Partial<ResizableSplitProps> = {}) => {
  const { container, unmount } = render(
    <ResizableSplit
      top={<div>Top content</div>}
      bottom={<div>Bottom content</div>}
      storageKey="split-key"
      ariaLabel="Resize panels"
      moveUpLabel="Move up"
      moveDownLabel="Move down"
      {...props}
    />,
  );
  const panes = container.querySelectorAll<HTMLElement>('.resizable-split__pane');
  return {
    container,
    unmount,
    topPane: panes[0],
    bottomPane: panes[1],
    bar: screen.getByRole('slider', { name: 'Resize panels' }),
    moveUp: screen.queryByRole('button', { name: 'Move up' }) as HTMLButtonElement,
    moveDown: screen.queryByRole('button', { name: 'Move down' }) as HTMLButtonElement,
  };
};

describe('sanitizeShare', () => {
  it.each([[0.3, 0.3], [0, 0], [1, 1]])('keeps %p', (input, expected) => {
    expect(sanitizeShare(input)).toBe(expected);
  });
  it.each([undefined, null, 'x', '0.3', NaN, Infinity, -0.1, 1.5, {}])('falls back to 0.5 for %p', (input) => {
    expect(sanitizeShare(input)).toBe(0.5);
  });
});

describe('clampShare', () => {
  it('returns the share unchanged before the container is measured', () => {
    expect(clampShare(0.9, 0, 120)).toBe(0.9);
    expect(clampShare(1.3, 0, 120)).toBe(1);
    expect(clampShare(-0.2, 0, 120)).toBe(0);
  });
  it('clamps to the minimum panel height on both ends', () => {
    expect(clampShare(0.05, 600, 120)).toBe(0.2);
    expect(clampShare(0.95, 600, 120)).toBe(0.8);
    expect(clampShare(0.5, 600, 120)).toBe(0.5);
  });
  it('falls back to an even split when both minimums do not fit', () => {
    expect(clampShare(0.9, 200, 120)).toBe(0.5);
  });
});

describe('<ResizableSplit />', () => {
  beforeAll(() => {
    (window as any).PointerEvent = PointerEventPolyfill;
    Element.prototype.setPointerCapture = jest.fn();
    Element.prototype.releasePointerCapture = jest.fn();
  });

  afterAll(() => {
    (window as any).PointerEvent = originalPointerEvent;
    Element.prototype.setPointerCapture = originalSetPointerCapture;
    Element.prototype.releasePointerCapture = originalReleasePointerCapture;
  });

  beforeEach(() => {
    initializeMocks();
    window.localStorage.clear();
    resizeCallbacks.clear();
    window.ResizeObserver = class {
      private callback: ResizeObserverCallback;

      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }

      observe(element: Element) {
        resizeCallbacks.set(element, this.callback);
      }

      unobserve() {}

      disconnect() {}
    };
    clientHeightSpy = jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    window.ResizeObserver = originalResizeObserver;
  });

  it('renders both slots around an accessible vertical slider at an even split', () => {
    const { topPane, bottomPane, bar } = renderSplit();
    expect(topPane).toHaveTextContent('Top content');
    expect(bottomPane).toHaveTextContent('Bottom content');
    expect(bar).toHaveAttribute('aria-orientation', 'vertical');
    expect(bar).toHaveAttribute('aria-valuemin', '20');
    expect(bar).toHaveAttribute('aria-valuemax', '80');
    expect(bar).toHaveAttribute('aria-valuenow', '50');
    expect(bar).toHaveAttribute('tabindex', '0');
    expect(topPane.id).not.toBe('');
    expect(bar).toHaveAttribute('aria-controls', topPane.id);
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.5);
    expect(Number(bottomPane.style.flexGrow)).toBeCloseTo(0.5);
  });

  it('reports the full range until measured, then the range the bar can move through', () => {
    clientHeightSpy.mockReturnValue(0);
    const { container, bar } = renderSplit();
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    clientHeightSpy.mockReturnValue(600); // 120px minimum
    measure(container);
    expect(bar).toHaveAttribute('aria-valuemin', '20');
    expect(bar).toHaveAttribute('aria-valuemax', '80');
  });

  it('shrinks the top pane on ArrowUp and grows it on ArrowDown by one step', async () => {
    const user = userEvent.setup();
    const { topPane, bottomPane, bar } = renderSplit();
    bar.focus();
    await user.keyboard('{ArrowUp}');
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.45);
    expect(Number(bottomPane.style.flexGrow)).toBeCloseTo(0.55);
    expect(bar).toHaveAttribute('aria-valuenow', '45');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.55);
    expect(bar).toHaveAttribute('aria-valuenow', '55');
  });

  it('ignores other keys', async () => {
    const user = userEvent.setup();
    const { topPane, bar } = renderSplit();
    bar.focus();
    await user.keyboard('{ArrowLeft}{Home}{Enter}');
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.5);
  });

  it('moves the split by the dragged distance over the measured height', () => {
    const { container, topPane, bar } = renderSplit();
    measure(container); // 600px available
    startDrag(bar, 100, 160); // 60px down = +0.1
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.6); // follows the pointer before release
    fireEvent.pointerUp(bar, { pointerId: 1 });
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.6);
    expect(bar).toHaveAttribute('aria-valuenow', '60');
    drag(bar, 100, 40); // 60px up from 0.6
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.5);
  });

  it('moves the split when a drag starts on the bar outside the grip', () => {
    const { container, topPane, bar } = renderSplit();
    measure(container);
    const row = bar.parentElement!; // the empty strip beside the grip has no role or text
    drag(row, 100, 160);
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.6);
    expect(bar).toHaveAttribute('aria-valuenow', '60');
    expect(window.localStorage.getItem('split-key')).toBe('0.6');
  });

  it('follows only the pointer that started the drag', () => {
    const { container, topPane, bar } = renderSplit();
    measure(container);
    fireEvent.pointerDown(bar, { clientY: 100, pointerId: 1, button: 0 });
    fireEvent.pointerDown(bar, { clientY: 300, pointerId: 2, button: 0 });
    fireEvent.pointerMove(bar, { clientY: 400, pointerId: 2 });
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.5);
    fireEvent.pointerMove(bar, { clientY: 160, pointerId: 1 });
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.6);
    fireEvent.pointerUp(bar, { pointerId: 2 });
    fireEvent.pointerMove(bar, { clientY: 220, pointerId: 1 });
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.7);
    expect(window.localStorage.getItem('split-key')).toBe('0.5');
    fireEvent.pointerUp(bar, { pointerId: 1 });
    expect(window.localStorage.getItem('split-key')).toBe('0.7');
  });

  it('clamps a drag at each panel\'s minimum height', () => {
    const { container, topPane, bar } = renderSplit();
    measure(container);
    drag(bar, 100, -1000);
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.2); // 120 / 600
    drag(bar, 100, 2000);
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.8);
  });

  it.each([
    ['ArrowUp', -1000, 0.2],
    ['ArrowDown', 2000, 0.8],
  ])('clamps %s at the minimum height too', async (key, dragTo, limit) => {
    const user = userEvent.setup();
    const { container, topPane, bar } = renderSplit();
    measure(container);
    drag(bar, 100, dragTo);
    bar.focus();
    await user.keyboard(`{${key}}`);
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(limit);
  });

  it('takes the minimum height in rem and follows the root font size when measured again', () => {
    // `setupTest.js` replaces `getComputedStyle` with a mock that reports no font size.
    const originalGetComputedStyle = window.getComputedStyle;
    let fontSize = '16px';
    window.getComputedStyle = () => ({ fontSize, getPropertyValue: () => '' }) as unknown as CSSStyleDeclaration;
    try {
      const { container, topPane, bar } = renderSplit({ minPanelHeightRem: 7.5 });
      measure(container);
      drag(bar, 100, -1000);
      expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.2); // 7.5 * 16px / 600px
      fontSize = '20px';
      measure(container);
      expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.25); // 7.5 * 20px / 600px
      expect(bar).toHaveAttribute('aria-valuemin', '25');
    } finally {
      window.getComputedStyle = originalGetComputedStyle;
    }
  });

  it('re-clamps the displayed share when the container shrinks and restores it when it grows', () => {
    const { container, topPane, bar } = renderSplit();
    measure(container); // 600
    drag(bar, 100, 280); // +0.3 -> 0.8, the max at 600px
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.8);
    clientHeightSpy.mockReturnValue(400); // max becomes 0.7
    measure(container);
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.7);
    clientHeightSpy.mockReturnValue(600);
    measure(container);
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.8);
  });

  it('clamps a drag that starts from a stored share beyond the limit', () => {
    window.localStorage.setItem('split-key', '0.9');
    clientHeightSpy.mockReturnValue(400); // max becomes 0.7
    const { container, bar } = renderSplit();
    measure(container);
    drag(bar, 100, 140); // would be 0.8 without the clamp
    expect(bar).toHaveAttribute('aria-valuenow', '70');
    expect(window.localStorage.getItem('split-key')).toBe('0.9'); // the clamped share equals the displayed one
  });

  it('ignores a secondary-button press', () => {
    const { container, topPane, bar } = renderSplit();
    measure(container);
    fireEvent.pointerDown(bar, { clientY: 100, pointerId: 1, button: 2 });
    fireEvent.pointerMove(bar, { clientY: 160, pointerId: 1 });
    fireEvent.pointerUp(bar, { pointerId: 1 });
    expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.5);
  });

  it('prevents the default action of the arrow keys', () => {
    const { bar } = renderSplit();
    expect(fireEvent.keyDown(bar, { key: 'ArrowDown' })).toBe(false);
    expect(fireEvent.keyDown(bar, { key: 'Enter' })).toBe(true);
  });

  describe('move buttons', () => {
    it('renders a button for each direction, outside the slider and around it in tab order', async () => {
      const user = userEvent.setup();
      const { bar, moveUp, moveDown } = renderSplit();
      expect(moveUp).toBeInTheDocument();
      expect(moveDown).toBeInTheDocument();
      expect(bar).not.toContainElement(moveUp);
      expect(bar).not.toContainElement(moveDown);
      expect(moveUp.parentElement).toBe(bar.parentElement);
      expect(moveDown.parentElement).toBe(bar.parentElement);
      moveUp.focus();
      await user.tab();
      expect(bar).toHaveFocus();
      await user.tab();
      expect(moveDown).toHaveFocus();
      expect(moveUp.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(bar.compareDocumentPosition(moveDown) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('grows the top pane by one step and stores it at once on "move down", and shrinks it on "move up"', async () => {
      const user = userEvent.setup();
      const { bar, moveUp, moveDown } = renderSplit();
      await user.click(moveDown);
      expect(bar).toHaveAttribute('aria-valuenow', '55');
      expect(window.localStorage.getItem('split-key')).toBe('0.55');
      await user.click(moveUp);
      await user.click(moveUp);
      expect(bar).toHaveAttribute('aria-valuenow', '45');
      expect(window.localStorage.getItem('split-key')).toBe('0.45');
    });

    it('disables a button at its limit, and leaves the stored share alone', async () => {
      window.localStorage.setItem('split-key', '0.9');
      clientHeightSpy.mockReturnValue(0);
      const user = userEvent.setup();
      const { container, bar, moveUp, moveDown } = renderSplit();
      expect(moveDown).toBeEnabled(); // both are enabled until measured
      clientHeightSpy.mockReturnValue(400); // max becomes 0.7
      measure(container);
      expect(bar).toHaveAttribute('aria-valuenow', '70');
      expect(moveDown).toBeDisabled();
      expect(moveUp).toBeEnabled();
      await user.click(moveDown);
      expect(bar).toHaveAttribute('aria-valuenow', '70');
      expect(window.localStorage.getItem('split-key')).toBe('0.9');
    });

    it('leaves nothing pending, so a later click on the slider does not rewrite storage', async () => {
      window.localStorage.setItem('split-key', '0.9');
      clientHeightSpy.mockReturnValue(400); // 0.9 displays as 0.7
      const user = userEvent.setup();
      const { container, bar, moveUp } = renderSplit();
      measure(container);
      await user.click(moveUp); // 0.65, stored
      expect(Number(window.localStorage.getItem('split-key'))).toBeCloseTo(0.65);
      window.localStorage.setItem('split-key', '0.123');
      fireEvent.pointerDown(bar, { clientY: 100, pointerId: 1, button: 0 });
      fireEvent.pointerUp(bar, { pointerId: 1 });
      expect(window.localStorage.getItem('split-key')).toBe('0.123');
    });

    it('steps a following ArrowDown from the displayed value', async () => {
      const user = userEvent.setup();
      const { bar, moveUp } = renderSplit();
      await user.click(moveUp);
      bar.focus();
      await user.keyboard('{ArrowDown}');
      expect(bar).toHaveAttribute('aria-valuenow', '50');
    });

    it('does not start a drag when a button is pressed', () => {
      const { container, bar, moveDown } = renderSplit();
      measure(container);
      fireEvent.pointerDown(moveDown, { clientY: 100, pointerId: 1, button: 0 });
      fireEvent.pointerMove(bar, { clientY: 160, pointerId: 1 });
      fireEvent.pointerUp(moveDown, { pointerId: 1 });
      expect(bar).toHaveAttribute('aria-valuenow', '50');
    });
  });

  describe('remembering the split', () => {
    it('starts from the stored share', () => {
      window.localStorage.setItem('split-key', '0.7');
      const { topPane, bar } = renderSplit();
      expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.7);
      expect(bar).toHaveAttribute('aria-valuenow', '70');
    });

    it.each(['not json', '"0.7"', 'null', '1.5', '-0.1', '{}'])('falls back to 0.5 for stored %s', (stored) => {
      window.localStorage.setItem('split-key', stored);
      const { topPane } = renderSplit();
      expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.5);
    });

    it('writes the share on release, not on every move', () => {
      const { container, bar } = renderSplit();
      measure(container);
      const before = window.localStorage.getItem('split-key');
      startDrag(bar, 100, 160);
      expect(window.localStorage.getItem('split-key')).toBe(before);
      fireEvent.pointerUp(bar, { pointerId: 1 });
      expect(window.localStorage.getItem('split-key')).toBe('0.6');
    });

    it('writes the share when the pointer is cancelled mid-drag', () => {
      const { container, bar } = renderSplit();
      measure(container);
      startDrag(bar, 100, 160);
      fireEvent.pointerCancel(bar, { pointerId: 1 });
      expect(window.localStorage.getItem('split-key')).toBe('0.6');
      fireEvent.pointerMove(bar, { clientY: 220, pointerId: 1 });
      expect(bar).toHaveAttribute('aria-valuenow', '60'); // the drag has ended
    });

    it('writes the share when the pointer capture is lost mid-drag', () => {
      const { container, bar } = renderSplit();
      measure(container);
      startDrag(bar, 100, 160);
      fireEvent.lostPointerCapture(bar, { pointerId: 1 });
      expect(window.localStorage.getItem('split-key')).toBe('0.6');
      fireEvent.pointerMove(bar, { clientY: 220, pointerId: 1 });
      expect(bar).toHaveAttribute('aria-valuenow', '60');
    });

    it('writes a held arrow key\'s share when focus leaves the bar before the key is released', async () => {
      const user = userEvent.setup();
      const { bar } = renderSplit({ bottom: <button type="button">After</button> });
      bar.focus();
      await user.keyboard('{ArrowDown>}');
      await user.tab();
      expect(bar).not.toHaveFocus();
      expect(window.localStorage.getItem('split-key')).toBe('0.55');
    });

    it('writes a pending share when unmounted mid-drag', () => {
      const { container, bar, unmount } = renderSplit();
      measure(container);
      startDrag(bar, 100, 160);
      unmount();
      expect(window.localStorage.getItem('split-key')).toBe('0.6');
    });

    it('writes the share when an arrow key is released', async () => {
      const user = userEvent.setup();
      const { bar } = renderSplit();
      bar.focus();
      await user.keyboard('{ArrowDown}');
      expect(window.localStorage.getItem('split-key')).toBe('0.55');
    });

    describe('with a stored share clamped on render', () => {
      beforeEach(() => {
        window.localStorage.setItem('split-key', '0.9');
        clientHeightSpy.mockReturnValue(400); // max becomes 0.7
      });

      it.each([
        ['on a click without a drag', 0, false],
        ['when a secondary button is released', 2, true],
      ])('does not rewrite the stored share %s', (_name, button, moves) => {
        const { container, topPane, bar } = renderSplit();
        measure(container);
        expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.7);
        fireEvent.pointerDown(bar, { clientY: 100, pointerId: 1, button });
        if (moves) {
          fireEvent.pointerMove(bar, { clientY: 160, pointerId: 1 });
        }
        fireEvent.pointerUp(bar, { pointerId: 1 });
        expect(window.localStorage.getItem('split-key')).toBe('0.9');
      });

      it('does not rewrite the stored share when an arrow key hits the limit', async () => {
        const user = userEvent.setup();
        const { container, bar } = renderSplit();
        measure(container);
        bar.focus();
        await user.keyboard('{ArrowDown}');
        expect(bar).toHaveAttribute('aria-valuenow', '70');
        expect(window.localStorage.getItem('split-key')).toBe('0.9');
      });

      it('stores the moved share when the key did change it', async () => {
        const user = userEvent.setup();
        const { container, bar } = renderSplit();
        measure(container);
        bar.focus();
        await user.keyboard('{ArrowUp}');
        expect(bar).toHaveAttribute('aria-valuenow', '65');
        expect(Number(window.localStorage.getItem('split-key'))).toBeCloseTo(0.65);
      });
    });

    it('still renders and resizes when storage throws', () => {
      jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('blocked');
      });
      const { container, topPane, bar } = renderSplit();
      expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.5);
      measure(container);
      drag(bar, 100, 160);
      expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.6);
    });

    it('keeps resizing when a write starts failing after mount', () => {
      const { container, topPane, bar } = renderSplit();
      measure(container);
      jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('quota');
      });
      drag(bar, 100, 160);
      expect(Number(topPane.style.flexGrow)).toBeCloseTo(0.6);
    });
  });
});
