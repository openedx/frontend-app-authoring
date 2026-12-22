import { renderHook, act } from '@testing-library/react';
import { initializeMocks } from '@src/testUtils';
import { makeEditorWrapper } from '@src/editors/editorTestRender';
import analyticsEvt from '@src/editors/data/constants/analyticsEvt';
import * as hooks from './hooks';
import * as appHooks from '@src/editors/hooks';
import { filterKeys, filterMessages } from './utils';

const mockRouterNavigate = jest.fn();
jest.mock('@src/editors/hooks', () => ({
  navigateTo: jest.fn(),
  sendEditorEvent: jest.fn(),
  useNavigateTo: () => mockRouterNavigate,
}));

const learningContextId = 'course-v1:Org+TS100+24';
const blockId = 'block-v1:Org+TS100+24+type@video+block@123';

describe('hooks module', () => {
  describe('useSearchAndSortProps', () => {
    it('should update search string', () => {
      const { result } = renderHook(() => hooks.useSearchAndSortProps());
      act(() => {
        result.current.onSearchChange({ target: { value: 'test' } });
      });
      expect(result.current.searchString).toBe('test');
    });

    it('should toggle hideSelectedVideos', () => {
      const { result } = renderHook(() => hooks.useSearchAndSortProps());
      expect(result.current.hideSelectedVideos).toBe(false);
      act(() => {
        result.current.onSwitchClick();
      });
      expect(result.current.hideSelectedVideos).toBe(true);
    });
  });

  describe('filterListBySearch', () => {
    it('filters videoList based on searchString', () => {
      const filtered = hooks.filterListBySearch({
        searchString: 'video',
        videoList: [{ displayName: 'video 1' }, { displayName: 'other' }],
      });
      expect(filtered).toHaveLength(1);
    });
  });

  describe('filterListByStatus', () => {
    it('returns full list for anyStatus', () => {
      const list = [{ status: 'uploading' }];
      const result = hooks.filterListByStatus({ statusFilter: filterKeys.anyStatus, videoList: list });
      expect(result).toEqual(list);
    });

    it('filters list by matching status', () => {
      const list = [
        { status: filterKeys.uploading },
        { status: filterKeys.failed },
      ];
      const result = hooks.filterListByStatus({ statusFilter: 'uploading', videoList: list });
      expect(result).toHaveLength(1);
      expect(result[0].status).toBe(filterKeys.uploading);
    });
  });

  describe('getstatusBadgeVariant', () => {
    it('returns correct variant for status', () => {
      expect(hooks.getstatusBadgeVariant({ status: filterKeys.failed })).toBe('danger');
      expect(hooks.getstatusBadgeVariant({ status: filterKeys.uploading })).toBe('light');
      expect(hooks.getstatusBadgeVariant({ status: 'unknown' })).toBe(null);
    });
  });

  describe('buildVideos', () => {
    it('converts rawVideos into display format', () => {
      const rawVideos = {
        one: {
          edx_video_id: 'vid1',
          client_video_id: 'Video 1',
          course_video_image_url: 'img1.jpg',
          created: '2024-01-01T00:00:00Z',
          status_nontranslated: filterKeys.uploading,
          duration: '10:00',
          transcripts: [],
        },
      };
      const result = hooks.buildVideos({ rawVideos });
      expect(result).toEqual([{
        id: 'vid1',
        displayName: 'Video 1',
        externalUrl: 'img1.jpg',
        dateAdded: new Date('2024-01-01T00:00:00Z'),
        locked: false,
        thumbnail: 'img1.jpg',
        status: filterKeys.uploading,
        statusBadgeVariant: 'light',
        statusMessage: filterMessages.uploading,
        duration: '10:00',
        transcripts: [],
      }]);
    });

    it('returns an empty list when there are no videos', () => {
      expect(hooks.buildVideos({ rawVideos: {} })).toEqual([]);
    });
  });

  describe('useVideoListProps - selectBtnProps', () => {
    const videos = [{ displayName: 'Test Video', status: 'ready' }];
    let wrapper;

    beforeEach(() => {
      initializeMocks();
      wrapper = makeEditorWrapper({
        learningContextId,
        blockId,
        blockType: 'video',
      });
    });

    it('navigates to video editor when a video is selected', async () => {
      const { result } = renderHook(
        () =>
          hooks.useVideoListProps({
            searchSortProps: {
              searchString: '',
              sortBy: 'dateNewest',
              filterBy: filterKeys.anyStatus,
              hideSelectedVideos: false,
            },
            videos,
          }),
        { wrapper },
      );

      act(() => {
        result.current.galleryProps.onHighlightChange({ target: { value: 'video123' } });
      });

      act(() => {
        result.current.selectBtnProps.onClick();
      });

      expect(mockRouterNavigate).toHaveBeenCalledWith(
        `/course/${learningContextId}/editor/video/${blockId}?selectedVideoId=video123`,
      );
      expect(appHooks.navigateTo).not.toHaveBeenCalled();
    });

    it('calls onSave instead when given', () => {
      const onSave = jest.fn();
      const { result } = renderHook(
        () =>
          hooks.useVideoListProps({
            searchSortProps: { searchString: '', sortBy: 'dateNewest', filterBy: filterKeys.anyStatus },
            videos,
            onSave,
          }),
        { wrapper },
      );
      act(() => {
        result.current.selectBtnProps.onClick();
      });
      expect(onSave).toHaveBeenCalled();
      expect(mockRouterNavigate).not.toHaveBeenCalled();
      expect(appHooks.navigateTo).not.toHaveBeenCalled();
    });

    it('sets showSelectVideoError to true if no video is selected', () => {
      const { result } = renderHook(
        () =>
          hooks.useVideoListProps({
            searchSortProps: {
              searchString: '',
              sortBy: 'dateNewest',
              filterBy: filterKeys.anyStatus,
              hideSelectedVideos: false,
            },
            videos,
          }),
        { wrapper },
      );

      act(() => {
        result.current.selectBtnProps.onClick();
      });

      expect(result.current.galleryError.show).toBe(true);
    });
  });

  describe('useVideoUploadHandler and useCancelHandler', () => {
    let wrapper;
    beforeEach(() => {
      initializeMocks();
      wrapper = makeEditorWrapper({
        learningContextId,
        blockId,
        blockType: 'video',
      });
    });

    it('opens the upload editor of the block', () => {
      const { result } = renderHook(() => hooks.useVideoUploadHandler({ replace: false }), { wrapper });
      result.current();
      expect(mockRouterNavigate).toHaveBeenCalledWith(`/course/${learningContextId}/editor/video_upload/${blockId}`);
      expect(appHooks.navigateTo).not.toHaveBeenCalled();
    });

    it('opens the upload editor of the block in place of the current page, with replace', () => {
      const { result } = renderHook(() => hooks.useVideoUploadHandler({ replace: true }), { wrapper });
      result.current();
      expect(mockRouterNavigate).toHaveBeenCalledWith(
        `/course/${learningContextId}/editor/video_upload/${blockId}`,
        { replace: true },
      );
      expect(appHooks.navigateTo).not.toHaveBeenCalled();
    });

    it('calls the given upload handler instead', () => {
      const uploadHandler = jest.fn();
      const { result } = renderHook(() => hooks.useVideoUploadHandler({ uploadHandler }), { wrapper });
      result.current();
      expect(uploadHandler).toHaveBeenCalled();
      expect(mockRouterNavigate).not.toHaveBeenCalled();
      expect(appHooks.navigateTo).not.toHaveBeenCalled();
    });

    it('returns to the unit with the gallery cancel event', () => {
      const { result } = renderHook(() => hooks.useCancelHandler(), { wrapper });
      result.current();
      expect(appHooks.sendEditorEvent).toHaveBeenCalledWith(
        analyticsEvt.videoGalleryCancelClick,
        { blockId, blockType: 'video', learningContextId },
      );
      // The return url is empty until the block's ancestors have loaded
      expect(mockRouterNavigate).toHaveBeenCalledWith('');
    });
  });
});
