import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { getCmsOrigin } from '@src/generic/hooks/origins';
import { useScrollToLastPosition } from './hooks';
import { iframeMessageTypes } from '../constants';

jest.useFakeTimers();

describe('useScrollToLastPosition', () => {
  const storageKey = 'createXBlockLastYPosition';
  let scrollToSpy;
  let clearTimeoutSpy;
  let setTimeoutSpy;
  let setStateSpy;

  beforeEach(() => {
    localStorage.clear();
    scrollToSpy = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
    setTimeoutSpy = jest.spyOn(global, 'setTimeout');
    setStateSpy = jest.spyOn(React, 'useState');
  });

  afterEach(() => {
    jest.clearAllTimers();
    scrollToSpy.mockRestore();
    clearTimeoutSpy.mockRestore();
    setTimeoutSpy.mockRestore();
    setStateSpy.mockRestore();
  });

  it('should not add event listener if no lastYPosition is in localStorage', () => {
    const addEventListenerSpy = jest.spyOn(window, 'addEventListener');

    renderHook(() => useScrollToLastPosition(storageKey));

    expect(addEventListenerSpy).not.toHaveBeenCalledWith('message', expect.any(Function));

    addEventListenerSpy.mockRestore();
  });

  it('should add event listener if lastYPosition exists in localStorage', () => {
    localStorage.setItem(storageKey, '500');

    const addEventListenerSpy = jest.spyOn(window, 'addEventListener');

    renderHook(() => useScrollToLastPosition(storageKey));

    expect(addEventListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));

    addEventListenerSpy.mockRestore();
  });

  it('should scroll to saved position on message event', () => {
    localStorage.setItem(storageKey, '500');

    const { unmount } = renderHook(() => useScrollToLastPosition(storageKey));

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', { data: { type: iframeMessageTypes.resize }, origin: getCmsOrigin() }),
      );
      jest.advanceTimersByTime(1000);
    });

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 500, behavior: 'smooth' });
    expect(localStorage.getItem(storageKey)).toBeNull();

    unmount();
  });

  it('should not scroll on a message from another origin than the CMS\'s', () => {
    localStorage.setItem(storageKey, '500');

    renderHook(() => useScrollToLastPosition(storageKey));

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: iframeMessageTypes.resize },
          origin: 'http://attacker.example.org',
        }),
      );
      jest.advanceTimersByTime(1000);
    });

    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(localStorage.getItem(storageKey)).toBe('500');
  });

  it('should clear timeout and remove event listener on unmount', () => {
    localStorage.setItem(storageKey, '500');

    const removeEventListenerSpy = jest.spyOn(window, 'removeEventListener');

    const { unmount } = renderHook(() => useScrollToLastPosition(storageKey));

    unmount();

    expect(removeEventListenerSpy).toHaveBeenCalledWith('message', expect.any(Function));
  });

  it('should clear previous timeout before setting a new one on multiple message events', () => {
    localStorage.setItem(storageKey, '500');

    renderHook(() => useScrollToLastPosition(storageKey));

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', { data: { type: iframeMessageTypes.resize }, origin: getCmsOrigin() }),
      );
      window.dispatchEvent(
        new MessageEvent('message', { data: { type: iframeMessageTypes.resize }, origin: getCmsOrigin() }),
      );
    });

    expect(clearTimeoutSpy).toHaveBeenCalled();
    expect(setTimeoutSpy).toHaveBeenCalledTimes(2);
  });

  it('should not scroll if multiple message events prevent execution of setTimeout callback', () => {
    localStorage.setItem(storageKey, '500');

    renderHook(() => useScrollToLastPosition(storageKey));

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', { data: { type: iframeMessageTypes.resize }, origin: getCmsOrigin() }),
      );
      jest.advanceTimersByTime(500);
      window.dispatchEvent(
        new MessageEvent('message', { data: { type: iframeMessageTypes.resize }, origin: getCmsOrigin() }),
      );
    });

    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('should scroll only after the final timeout', () => {
    localStorage.setItem(storageKey, '500');

    renderHook(() => useScrollToLastPosition(storageKey));

    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', { data: { type: iframeMessageTypes.resize }, origin: getCmsOrigin() }),
      );
      jest.advanceTimersByTime(1000);
    });

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 500, behavior: 'smooth' });
  });

  it('should NOT set hasLastPosition to false if lastYPosition exists and is valid', () => {
    localStorage.setItem(storageKey, '500');

    renderHook(() => useScrollToLastPosition(storageKey));

    expect(setStateSpy).not.toHaveBeenCalledWith(false);
  });
});
