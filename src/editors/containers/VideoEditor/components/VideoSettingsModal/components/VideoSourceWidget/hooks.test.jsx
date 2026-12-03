import { act, renderHook } from '@src/testUtils';
import * as hooks from './hooks';

const youtubeId = 'yOuTuBEiD';
const youtubeUrl = `https://youtu.be/${youtubeId}`;

describe('VideoSourceWidget hooks', () => {
  let hook;
  describe('sourceHooks', () => {
    const updateField = jest.fn();
    const checkTranscriptsForImport = jest.fn();
    const setAlert = jest.fn();
    beforeEach(() => {
      jest.clearAllMocks();
      hook = hooks.sourceHooks({
        updateField,
        checkTranscriptsForImport,
        previousVideoId: 'soMEvALuE',
        setAlert,
      });
    });
    describe('updateVideoURL', () => {
      it('sets the new videoSource', () => {
        hook.updateVideoURL({ target: { value: 'http://video.mp4' } }, 'video-id');
        expect(updateField).toHaveBeenCalledWith({ videoSource: 'http://video.mp4' });
        expect(checkTranscriptsForImport).not.toHaveBeenCalled();
      });
      it('checks the transcripts of a new YouTube videoSource', () => {
        hook.updateVideoURL({ target: { value: youtubeUrl } }, 'video-id');
        expect(checkTranscriptsForImport).toHaveBeenCalledWith({ videoId: 'video-id', youTubeId: youtubeId });
      });
    });
    describe('updateVideoId', () => {
      it('sets the new videoId and raises the alert', () => {
        hook.updateVideoId({ target: { value: 'newVideoId' } });
        expect(updateField).toHaveBeenCalledWith({ videoId: 'newVideoId' });
        expect(setAlert).toHaveBeenCalled();
      });
      it('does not raise the alert for an empty value', () => {
        hook.updateVideoId({ target: { value: '' } });
        expect(updateField).toHaveBeenCalledWith({ videoId: '' });
        expect(setAlert).not.toHaveBeenCalled();
      });
      it('does not raise the alert for an unchanged value', () => {
        hook.updateVideoId({ target: { value: 'soMEvALuE' } });
        expect(setAlert).not.toHaveBeenCalled();
      });
    });
  });

  describe('fallbackHooks', () => {
    const fallbackVideos = ['sOmERAndoMuRl1', 'sOmERAndoMuRl2', 'sOmERAndoMuRl1', ''];
    const updateField = jest.fn();
    beforeEach(() => {
      hook = hooks.fallbackHooks({ fallbackVideos, updateField });
    });
    it('addFallbackVideo appends a new empty element', () => {
      hook.addFallbackVideo();
      expect(updateField).toHaveBeenCalledWith({ fallbackVideos: [...fallbackVideos, ''] });
    });
    it('deleteFallbackVideo removes the element at the given index', () => {
      hook.deleteFallbackVideo(0);
      expect(updateField).toHaveBeenCalledWith({ fallbackVideos: ['sOmERAndoMuRl2', 'sOmERAndoMuRl1', ''] });
    });
  });

  describe('videoIdChangeAlert', () => {
    it('can be shown and dismissed', () => {
      const { result } = renderHook(() => hooks.videoIdChangeAlert());
      expect(result.current.videoIdChangeAlert.show).toEqual(false);
      act(() => result.current.videoIdChangeAlert.set());
      expect(result.current.videoIdChangeAlert.show).toEqual(true);
      act(() => result.current.videoIdChangeAlert.dismiss());
      expect(result.current.videoIdChangeAlert.show).toEqual(false);
    });
  });
});
