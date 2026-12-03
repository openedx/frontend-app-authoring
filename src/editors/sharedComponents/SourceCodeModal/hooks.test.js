import { renderHook } from '@testing-library/react';

import { getSaveBtnProps, prepareSourceCodeModal } from './hooks';

describe('SourceCodeModal hooks', () => {
  const mockContent = 'sOmEMockHtML';
  let mockEditorRef;
  let mockClose;

  beforeEach(() => {
    mockEditorRef = {
      current: {
        setContent: jest.fn(),
        getContent: jest.fn(() => mockContent),
      },
    };
    mockClose = jest.fn();
  });

  describe('getSaveBtnProps', () => {
    it('copies the code editor contents into the text editor and closes', () => {
      const ref = { current: { state: { doc: mockContent } } };
      getSaveBtnProps({ ref, editorRef: mockEditorRef, close: mockClose }).onClick();
      expect(mockEditorRef.current.setContent).toHaveBeenCalledWith(mockContent);
      expect(mockClose).toHaveBeenCalled();
    });

    it('does nothing while the code editor is not mounted', () => {
      getSaveBtnProps({ ref: { current: null }, editorRef: mockEditorRef, close: mockClose }).onClick();
      expect(mockEditorRef.current.setContent).not.toHaveBeenCalled();
      expect(mockClose).not.toHaveBeenCalled();
    });
  });

  describe('prepareSourceCodeModal', () => {
    it('returns the text editor contents, a ref, and a save button wired to that ref', () => {
      const { result } = renderHook(() => prepareSourceCodeModal({ editorRef: mockEditorRef, close: mockClose }));
      expect(result.current.value).toEqual(mockContent);

      result.current.ref.current = { state: { doc: 'edited' } };
      result.current.saveBtnProps.onClick();
      expect(mockEditorRef.current.setContent).toHaveBeenCalledWith('edited');
      expect(mockClose).toHaveBeenCalled();
    });

    it('returns a null value when the text editor cannot provide contents', () => {
      const { result } = renderHook(() => prepareSourceCodeModal({ editorRef: { current: null }, close: mockClose }));
      expect(result.current.value).toBeNull();
    });
  });
});
