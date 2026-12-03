import { act, renderHook } from '@testing-library/react';

import * as hooks from './hooks';
import { sortKeys } from './utils';
import messages from './messages';

const testValue = 'testVALUEVALIDIMAGE';
const smallFile = { value: testValue, size: 2000 };
const bigFile = { value: testValue, size: 90000000 };

const image = (displayName, dateAdded) => ({ id: `${displayName}-id`, displayName, dateAdded });
const images = [
  image('beta', 2),
  image('Alpha', 1),
  image('gamma test', 3),
];
const names = (list) => list.map(({ displayName }) => displayName);

describe('SelectImageModal hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('searchAndSortHooks', () => {
    const render = () => renderHook(() => hooks.searchAndSortHooks());

    it('starts with an empty search, sorted by newest', () => {
      const { result } = render();
      expect(result.current.searchString).toEqual('');
      expect(result.current.sortBy).toEqual(sortKeys.dateNewest);
    });
    it('updates the search from an input change, and clears it', () => {
      const { result } = render();
      act(() => result.current.onSearchChange({ target: { value: testValue } }));
      expect(result.current.searchString).toEqual(testValue);
      act(() => result.current.clearSearchString());
      expect(result.current.searchString).toEqual('');
    });
    it('returns a sort click handler per key', () => {
      const { result } = render();
      const handler = result.current.onSortClick(sortKeys.nameAscending);
      expect(result.current.sortBy).toEqual(sortKeys.dateNewest);
      act(() => handler());
      expect(result.current.sortBy).toEqual(sortKeys.nameAscending);
    });
  });

  describe('filteredList', () => {
    it('keeps the images whose displayName contains the search, ignoring case', () => {
      const imageList = ['test', 'TEst', 'eeees', 'essSSSS', 'bad', 'other', 'bad stuff']
        .map((displayName) => ({ displayName }));
      expect(names(hooks.filteredList({ searchString: 'eS', imageList })))
        .toEqual(['test', 'TEst', 'eeees', 'essSSSS']);
    });
  });

  describe('displayList', () => {
    it('filters by the search string', () => {
      expect(names(hooks.displayList({ images, searchString: 'TEST', sortBy: sortKeys.dateNewest })))
        .toEqual(['gamma test']);
    });
    it.each([
      [sortKeys.dateNewest, ['gamma test', 'beta', 'Alpha']],
      [sortKeys.dateOldest, ['Alpha', 'beta', 'gamma test']],
      [sortKeys.nameAscending, ['Alpha', 'beta', 'gamma test']],
      [sortKeys.nameDescending, ['gamma test', 'beta', 'Alpha']],
    ])('sorts by %s', (sortBy, expected) => {
      expect(names(hooks.displayList({ images, searchString: '', sortBy }))).toEqual(expected);
    });
    it('defaults to sorting by newest', () => {
      expect(names(hooks.displayList({ images, searchString: '', sortBy: 'unknown' })))
        .toEqual(['gamma test', 'beta', 'Alpha']);
    });
  });

  describe('imgListHooks', () => {
    const setSelection = jest.fn();
    const fetchNextPage = jest.fn();
    const render = (searchSortProps = { searchString: '', sortBy: sortKeys.dateNewest }) =>
      renderHook(() =>
        hooks.imgListHooks({
          setSelection,
          fetchNextPage,
          searchSortProps,
          images,
          imageCount: 3,
        })
      );

    it('lists the images filtered and sorted by the search props', () => {
      const { result } = render({ searchString: 'a', sortBy: sortKeys.nameAscending });
      expect(names(result.current.galleryProps.displayList)).toEqual(['Alpha', 'beta', 'gamma test']);
      expect(result.current.galleryProps.galleryIsEmpty).toEqual(false);
      expect(result.current.galleryProps.searchIsEmpty).toEqual(false);
      expect(result.current.galleryProps.fetchNextPage).toBe(fetchNextPage);
      expect(result.current.galleryProps.assetCount).toEqual(3);
    });
    it('says the search is empty when nothing matches', () => {
      const { result } = render({ searchString: 'nothing like it', sortBy: sortKeys.dateNewest });
      expect(result.current.galleryProps.searchIsEmpty).toEqual(true);
    });
    it('selects the highlighted image on select', () => {
      const { result } = render();
      expect(result.current.galleryProps.highlighted).toBeNull();
      act(() => result.current.galleryProps.onHighlightChange({ target: { value: 'beta-id' } }));
      expect(result.current.galleryProps.highlighted).toEqual('beta-id');
      result.current.selectBtnProps.onClick();
      expect(setSelection).toHaveBeenCalledWith(images[0]);
      expect(result.current.galleryError.show).toEqual(false);
    });
    it('shows the gallery error on select when nothing is highlighted', () => {
      const { result } = render();
      act(() => result.current.selectBtnProps.onClick());
      expect(setSelection).not.toHaveBeenCalled();
      expect(result.current.galleryError.show).toEqual(true);
      expect(result.current.galleryError.message).toEqual(messages.selectImageError);
      act(() => result.current.galleryError.dismiss());
      expect(result.current.galleryError.show).toEqual(false);
      act(() => result.current.galleryError.set());
      expect(result.current.galleryError.show).toEqual(true);
    });
    it('sets and dismisses the input error', () => {
      const { result } = render();
      expect(result.current.inputError.show).toEqual(false);
      act(() => result.current.inputError.set());
      expect(result.current.inputError.show).toEqual(true);
      expect(result.current.inputError.message).toEqual(messages.fileSizeError);
      act(() => result.current.inputError.dismiss());
      expect(result.current.inputError.show).toEqual(false);
    });
  });

  describe('checkValidFileSize', () => {
    const clearSelection = jest.fn();
    const onSizeFail = jest.fn();
    it('refuses a file over 10 MB, clearing the selection', () => {
      expect(hooks.checkValidFileSize({ selectedFile: bigFile, clearSelection, onSizeFail })).toEqual(false);
      expect(clearSelection).toHaveBeenCalled();
      expect(onSizeFail).toHaveBeenCalled();
    });
    it('accepts a smaller file', () => {
      expect(hooks.checkValidFileSize({ selectedFile: smallFile, clearSelection, onSizeFail })).toEqual(true);
      expect(clearSelection).not.toHaveBeenCalled();
      expect(onSizeFail).not.toHaveBeenCalled();
    });
  });

  describe('fileInputHooks', () => {
    const setSelection = jest.fn();
    const clearSelection = jest.fn();
    const uploadImage = jest.fn();
    let imgList;
    const render = () =>
      renderHook(() =>
        hooks.fileInputHooks({
          setSelection,
          clearSelection,
          imgList,
          uploadImage,
        })
      );

    beforeEach(() => {
      imgList = { inputError: { show: false, dismiss: jest.fn(), set: jest.fn() } };
    });

    it('clicks the file input through its ref', () => {
      const { result } = render();
      const click = jest.fn();
      result.current.ref.current = { click };
      result.current.click();
      expect(click).toHaveBeenCalled();
    });
    it('uploads the first picked file, selecting it once uploaded', () => {
      const { result } = render();
      result.current.addFile({ target: { files: [smallFile] } });
      expect(uploadImage).toHaveBeenCalledWith({ file: smallFile, setSelection });
      expect(imgList.inputError.set).not.toHaveBeenCalled();
    });
    it('does not upload a file over 10 MB, showing the input error instead', () => {
      const { result } = render();
      result.current.addFile({ target: { files: [bigFile] } });
      expect(uploadImage).not.toHaveBeenCalled();
      expect(clearSelection).toHaveBeenCalled();
      expect(imgList.inputError.set).toHaveBeenCalled();
    });
    it('does nothing when no file was picked', () => {
      const { result } = render();
      result.current.addFile({ target: { files: [] } });
      expect(uploadImage).not.toHaveBeenCalled();
    });
  });

  describe('imgHooks', () => {
    const setSelection = jest.fn();
    const clearSelection = jest.fn();
    const fetchNextPage = jest.fn();
    const uploadImage = jest.fn();
    const render = () =>
      renderHook(() =>
        hooks.imgHooks({
          setSelection,
          clearSelection,
          images,
          imageCount: 3,
          fetchNextPage,
          uploadImage,
        })
      );

    it('filters the gallery with the search props it returns', () => {
      const { result } = render();
      expect(names(result.current.galleryProps.displayList)).toEqual(['gamma test', 'beta', 'Alpha']);
      act(() => result.current.searchSortProps.onSearchChange({ target: { value: 'alp' } }));
      expect(names(result.current.galleryProps.displayList)).toEqual(['Alpha']);
      act(() => result.current.searchSortProps.onSortClick(sortKeys.dateOldest)());
      act(() => result.current.searchSortProps.clearSearchString());
      expect(names(result.current.galleryProps.displayList)).toEqual(['Alpha', 'beta', 'gamma test']);
    });
    it('shows the input error when a picked file is too big', () => {
      const { result } = render();
      act(() => result.current.fileInput.addFile({ target: { files: [bigFile] } }));
      expect(result.current.inputError.show).toEqual(true);
      expect(clearSelection).toHaveBeenCalled();
      expect(uploadImage).not.toHaveBeenCalled();
    });
    it('uploads a picked file', () => {
      const { result } = render();
      result.current.fileInput.addFile({ target: { files: [smallFile] } });
      expect(uploadImage).toHaveBeenCalledWith({ file: smallFile, setSelection });
    });
    it('selects the highlighted image, or shows the gallery error', () => {
      const { result } = render();
      act(() => result.current.selectBtnProps.onClick());
      expect(result.current.galleryError.show).toEqual(true);
      act(() => result.current.galleryProps.onHighlightChange({ target: { value: 'Alpha-id' } }));
      result.current.selectBtnProps.onClick();
      expect(setSelection).toHaveBeenCalledWith(images[1]);
    });
  });
});
