import { act, initializeMocks, renderHook } from '@src/testUtils';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import { makeVideoEditorWrapper } from '@src/editors/containers/VideoEditor/videoEditorTestRender';

import * as hooks from './hooks';

const testValue = 'my-test-value';
const testValue2 = 'my-test-value-2';

const event = (value) => ({ target: { value } });

/** Renders a widget hook together with the video editor state it is tied to. */
const renderWidget = (useWidget, videoState) =>
  renderHook(
    () => ({ widget: useWidget(), editor: useVideoEditor() }),
    { wrapper: makeVideoEditorWrapper({ videoState }) },
  );

describe('Video Settings modal hooks', () => {
  beforeEach(() => {
    initializeMocks();
  });

  describe('updatedArray', () => {
    it('returns a new array with the given index replaced', () => {
      const testArray = ['0', '1', '2', '3', '4'];
      const oldArray = [...testArray];
      expect(hooks.updatedArray(testArray, 3, testValue)).toEqual(['0', '1', '2', testValue, '4']);
      expect(testArray).toEqual(oldArray);
    });
  });

  describe('updatedObject', () => {
    it('returns a new object with the given index replaced', () => {
      const testObj = { some: 'data', key: testValue };
      const oldObj = { ...testObj };
      expect(hooks.updatedObject(testObj, 'key', testValue2)).toEqual({ ...testObj, key: testValue2 });
      expect(testObj).toEqual(oldObj);
    });
  });

  describe('genericWidget', () => {
    it('starts from the state value', () => {
      const { result } = renderWidget(() => hooks.genericWidget({ key: 'videoId' }), { videoId: testValue });
      expect(result.current.widget.formValue).toEqual(testValue);
      expect(result.current.widget.local).toEqual(testValue);
    });

    it('changes only the local value while typing, and both on blur', () => {
      const { result } = renderWidget(() => hooks.genericWidget({ key: 'videoId' }), { videoId: testValue });
      act(() => {
        result.current.widget.onChange(event(testValue2));
      });
      expect(result.current.widget.local).toEqual(testValue2);
      expect(result.current.editor.state.videoId).toEqual(testValue);
      act(() => {
        result.current.widget.onBlur(event(testValue2));
      });
      expect(result.current.editor.state.videoId).toEqual(testValue2);
    });

    it('sets both values when a checkbox changes', () => {
      const { result } = renderWidget(
        () => hooks.genericWidget({ key: 'allowVideoDownloads' }),
        { allowVideoDownloads: false },
      );
      act(() => {
        result.current.widget.onCheckedChange({ target: { checked: true } });
      });
      expect(result.current.widget.local).toBe(true);
      expect(result.current.editor.state.allowVideoDownloads).toBe(true);
    });

    it('follows changes made to the state elsewhere', () => {
      const { result } = renderWidget(() => hooks.genericWidget({ key: 'videoId' }), { videoId: testValue });
      act(() => {
        result.current.editor.updateField({ videoId: testValue2 });
      });
      expect(result.current.widget.local).toEqual(testValue2);
    });
  });

  describe('arrayWidget', () => {
    it('edits one element, locally while typing and in the state on blur', () => {
      const { result } = renderWidget(() => hooks.arrayWidget({ key: 'fallbackVideos' }), {
        fallbackVideos: ['a', 'b'],
      });
      act(() => {
        result.current.widget.onChange(1)(event('c'));
      });
      expect(result.current.widget.local).toEqual(['a', 'c']);
      expect(result.current.editor.state.fallbackVideos).toEqual(['a', 'b']);
      act(() => {
        result.current.widget.onBlur(1)(event('c'));
      });
      expect(result.current.editor.state.fallbackVideos).toEqual(['a', 'c']);
    });

    it('clears an element', () => {
      const { result } = renderWidget(() => hooks.arrayWidget({ key: 'fallbackVideos' }), {
        fallbackVideos: ['a', 'b'],
      });
      act(() => {
        result.current.widget.onClear(0)();
      });
      expect(result.current.editor.state.fallbackVideos).toEqual(['', 'b']);
    });
  });

  describe('objectWidget', () => {
    it('edits one key, locally while typing and in the state on blur', () => {
      const { result } = renderWidget(
        () => hooks.objectWidget({ key: 'selectedVideoTranscriptUrls' }),
        { selectedVideoTranscriptUrls: { en: 'a' } },
      );
      act(() => {
        result.current.widget.onChange('fr')(event('b'));
      });
      expect(result.current.widget.local).toEqual({ en: 'a', fr: 'b' });
      expect(result.current.editor.state.selectedVideoTranscriptUrls).toEqual({ en: 'a' });
      act(() => {
        result.current.widget.onBlur('fr')(event('b'));
      });
      expect(result.current.editor.state.selectedVideoTranscriptUrls).toEqual({ en: 'a', fr: 'b' });
    });
  });

  describe('widgetValues', () => {
    it('calls each field widget with its key', () => {
      const fields = {
        one: jest.fn(({ key }) => ({ v1: key })),
        two: jest.fn(({ key }) => ({ v2: key })),
      };
      expect(hooks.widgetValues({ fields })).toEqual({ one: { v1: 'one' }, two: { v2: 'two' } });
    });
  });
});
