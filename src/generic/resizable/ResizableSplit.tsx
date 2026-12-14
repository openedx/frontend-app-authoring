import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import {
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Icon, IconButton } from '@openedx/paragon';
import { DragHandle, KeyboardArrowDown, KeyboardArrowUp } from '@openedx/paragon/icons';
import { useStickyState } from '@src/hooks';

const DEFAULT_SHARE = 0.5;
const MIN_PANEL_HEIGHT_REM = 7.5;
const FALLBACK_ROOT_FONT_SIZE = 16; // px
const KEYBOARD_STEP = 0.05;

export const sanitizeShare = (value: unknown): number => (
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? value : DEFAULT_SHARE
);

/**
 * Keeps both panels at least `minPanelHeight` tall. Bounds `share` to 0..1 while the
 * container is unmeasured (`availableHeight <= 0`), and returns an even split when both
 * minimums cannot fit.
 */
export const clampShare = (share: number, availableHeight: number, minPanelHeight: number): number => {
  if (availableHeight <= 0) {
    return Math.min(Math.max(share, 0), 1);
  }
  if (2 * minPanelHeight >= availableHeight) {
    return DEFAULT_SHARE;
  }
  const minShare = minPanelHeight / availableHeight;
  return Math.min(Math.max(share, minShare), 1 - minShare);
};

export interface ResizableSplitProps {
  top: ReactNode;
  bottom: ReactNode;
  storageKey: string;
  ariaLabel: string;
  /** Accessible name of the button that makes the top panel shorter. */
  moveUpLabel: string;
  /** Accessible name of the button that makes the top panel taller. */
  moveDownLabel: string;
  /** Smallest height of either panel, in rem. */
  minPanelHeightRem?: number;
}

/**
 * Stacks `top` and `bottom` around a horizontal bar that the user drags, or moves
 * with ArrowUp and ArrowDown, to trade height between the two. Two buttons beside the bar
 * move it one step per click, for users who cannot drag. The share is the fraction
 * of the height given to the top panel, from 0 to 1, and is remembered in localStorage
 * under `storageKey`.
 */
export const ResizableSplit = ({
  top,
  bottom,
  storageKey,
  ariaLabel,
  moveUpLabel,
  moveDownLabel,
  minPanelHeightRem = MIN_PANEL_HEIGHT_REM,
}: ResizableSplitProps) => {
  const [storedShare, setStoredShare] = useStickyState<unknown>(DEFAULT_SHARE, storageKey);
  const [share, setShare] = useState(() => sanitizeShare(storedShare));
  const [availableHeight, setAvailableHeight] = useState(0);
  const [rootFontSize, setRootFontSize] = useState(FALLBACK_ROOT_FONT_SIZE);
  const topPaneId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  // Id of the pointer that is dragging the bar, or null when no drag is under way.
  const dragPointerIdRef = useRef<number | null>(null);
  const dragStartYRef = useRef(0);
  const dragStartShareRef = useRef(DEFAULT_SHARE);
  // Latest share set by a drag or key since the last commit, or null when nothing changed.
  const pendingShareRef = useRef<number | null>(null);
  const minPanelHeight = minPanelHeightRem * rootFontSize;
  const displayedShare = clampShare(share, availableHeight, minPanelHeight);
  const storageKeyRef = useRef(storageKey);
  storageKeyRef.current = storageKey;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return undefined;
    }
    const measure = () => {
      setAvailableHeight(root.clientHeight - (barRef.current?.offsetHeight ?? 0));
      const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      setRootFontSize(Number.isFinite(fontSize) && fontSize > 0 ? fontSize : FALLBACK_ROOT_FONT_SIZE);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  // `setStoredShare` writes from an effect, and effects do not run after unmount, so a share
  // that is still pending at unmount is written to localStorage directly.
  useEffect(() => () => {
    if (pendingShareRef.current !== null) {
      try {
        window.localStorage.setItem(storageKeyRef.current, JSON.stringify(pendingShareRef.current));
      } catch {
        // Storage may be unavailable, in which case the split is not remembered.
      }
    }
  }, []);

  const updateShare = (next: number) => {
    if (pendingShareRef.current !== null || next !== displayedShare) {
      pendingShareRef.current = next;
    }
    setShare(next);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // The move buttons sit inside the draggable bar, and a press on one must stay a click.
    if (event.button !== 0 || dragPointerIdRef.current !== null || (event.target as Element).closest('button')) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartYRef.current = event.clientY;
    dragStartShareRef.current = displayedShare;
    dragPointerIdRef.current = event.pointerId;
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== dragPointerIdRef.current || availableHeight <= 0) {
      return;
    }
    const delta = (event.clientY - dragStartYRef.current) / availableHeight;
    updateShare(clampShare(dragStartShareRef.current + delta, availableHeight, minPanelHeight));
  };

  // Written on release only, so a drag does not hit localStorage on every move. A release
  // without a change leaves the stored preference alone, since the displayed share may be a
  // clamped version of it.
  const commit = () => {
    if (pendingShareRef.current === null) {
      return;
    }
    setStoredShare(pendingShareRef.current);
    pendingShareRef.current = null;
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== dragPointerIdRef.current) {
      return;
    }
    dragPointerIdRef.current = null;
    commit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return;
    }
    event.preventDefault();
    const delta = event.key === 'ArrowUp' ? -KEYBOARD_STEP : KEYBOARD_STEP;
    updateShare(clampShare((pendingShareRef.current ?? displayedShare) + delta, availableHeight, minPanelHeight));
  };

  // Stored at once, since a click has no release event to commit on. A step that the clamp
  // turns into no change must not overwrite the stored preference.
  const moveByStep = (delta: number) => {
    const next = clampShare(displayedShare + delta, availableHeight, minPanelHeight);
    if (next === displayedShare) {
      return;
    }
    pendingShareRef.current = null;
    setShare(next);
    setStoredShare(next);
  };

  const canMove = (delta: number) => (
    availableHeight <= 0 || clampShare(displayedShare + delta, availableHeight, minPanelHeight) !== displayedShare
  );

  const handleKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      commit();
    }
  };

  return (
    <div ref={rootRef} className="resizable-split">
      <div id={topPaneId} className="resizable-split__pane" style={{ flexGrow: displayedShare }}>
        {top}
      </div>
      <div
        ref={barRef}
        className="resizable-split__bar d-flex align-items-center justify-content-center"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
      >
        <div className="resizable-split__cluster">
          <IconButton
            src={KeyboardArrowUp}
            iconAs={Icon}
            alt={moveUpLabel}
            variant="dark"
            size="inline"
            disabled={!canMove(-KEYBOARD_STEP)}
            onClick={() => moveByStep(-KEYBOARD_STEP)}
          />
          <div
            className="resizable-split__handle d-flex align-items-center justify-content-center"
            // A focusable `separator` is the ARIA window-splitter role, but NVDA keeps the arrow keys
            // in browse mode for it, so the bar is exposed as a slider.
            role="slider"
            aria-orientation="vertical"
            aria-label={ariaLabel}
            aria-controls={topPaneId}
            aria-valuemin={Math.round(clampShare(0, availableHeight, minPanelHeight) * 100)}
            aria-valuemax={Math.round(clampShare(1, availableHeight, minPanelHeight) * 100)}
            aria-valuenow={Math.round(displayedShare * 100)}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            onBlur={commit}
          >
            <Icon src={DragHandle} size="xs" />
          </div>
          <IconButton
            src={KeyboardArrowDown}
            iconAs={Icon}
            alt={moveDownLabel}
            variant="dark"
            size="inline"
            disabled={!canMove(KEYBOARD_STEP)}
            onClick={() => moveByStep(KEYBOARD_STEP)}
          />
        </div>
      </div>
      <div className="resizable-split__pane" style={{ flexGrow: 1 - displayedShare }}>
        {bottom}
      </div>
    </div>
  );
};
