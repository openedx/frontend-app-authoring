import { fireEvent, renderHook } from '@testing-library/react';
import { useLocation, useNavigate } from 'react-router-dom';

import { useScrollToHashElement, useEscapeClick, useLoadOnScroll } from './hooks';

jest.mock('react-router-dom', () => ({
  useLocation: jest.fn(),
  useNavigate: jest.fn(),
}));

const mockNavigate = jest.fn();

describe('Custom Hooks', () => {
  describe('useScrollToHashElement', () => {
    beforeEach(() => {
      window.location.hash = '#test';
      document.body.innerHTML = '<div id="test">Test Element</div>';

      Element.prototype.scrollIntoView = jest.fn();

      jest.mocked(useLocation).mockReturnValue({
        pathname: '/test',
        state: null,
        search: '',
        hash: '',
        key: 'default',
      });
      jest.mocked(useNavigate).mockReturnValue(mockNavigate);
    });

    afterEach(() => {
      jest.clearAllMocks();
      window.location.hash = '';
    });

    it('scrolls to element with the hash and replaces the URL hash', () => {
      renderHook(() => useScrollToHashElement({ isLoading: false }));
      const element = document.getElementById('test');

      expect(element).toBeInTheDocument();
      expect(element?.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
      expect(mockNavigate).toHaveBeenCalledWith(
        { pathname: '/test', hash: '' },
        { replace: true, preventScrollReset: true },
      );
    });
  });

  describe('useEscapeClick', () => {
    it('calls onEscape when Escape key is pressed', () => {
      const onEscape = jest.fn();

      renderHook(() => useEscapeClick({ onEscape, dependency: [] }));

      fireEvent.keyDown(window, { key: 'Escape' });

      expect(onEscape).toHaveBeenCalledTimes(1);
    });

    it('does not call onEscape for other keys', () => {
      const onEscape = jest.fn();

      renderHook(() => useEscapeClick({ onEscape, dependency: [] }));

      fireEvent.keyDown(window, { key: 'Enter' });

      expect(onEscape).not.toHaveBeenCalled();
    });
  });

  describe('useLoadOnScroll', () => {
    const fetchNextPage = jest.fn();

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('calls fetchNextPage when scrolled near the bottom', () => {
      renderHook(() => useLoadOnScroll(true, false, fetchNextPage, true));

      Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 1000 });
      Object.defineProperty(document.body, 'scrollHeight', { writable: true, configurable: true, value: 1500 });
      window.scrollY = 1200;

      fireEvent.scroll(window);

      // Called on scroll once and then due to content being less than screen height
      // and hasNextPage being true.
      expect(fetchNextPage).toHaveBeenCalledTimes(2);
    });

    it('does not call fetchNextPage if not near the bottom', () => {
      renderHook(() => useLoadOnScroll(true, false, fetchNextPage, true));

      Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 1000 });
      Object.defineProperty(document.body, 'scrollHeight', { writable: true, configurable: true, value: 2000 });
      window.scrollY = 500;

      fireEvent.scroll(window);

      expect(fetchNextPage).not.toHaveBeenCalled();
    });

    it('does not call fetchNextPage if fetching is in progress', () => {
      renderHook(() => useLoadOnScroll(true, true, fetchNextPage, true));

      fireEvent.scroll(window);

      expect(fetchNextPage).not.toHaveBeenCalled();
    });

    it('does not call fetchNextPage if hasNextPage is false', () => {
      renderHook(() => useLoadOnScroll(false, false, fetchNextPage, true));

      fireEvent.scroll(window);

      expect(fetchNextPage).not.toHaveBeenCalled();
    });
  });
});
