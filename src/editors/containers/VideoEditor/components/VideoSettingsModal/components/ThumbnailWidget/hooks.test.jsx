import 'jest-canvas-mock';
import { keyStore } from '@src/editors/utils';
import * as hooks from './hooks';

const hookKeys = keyStore(hooks);
const testValue = 'testVALUEVALIDIMAGE';
const selectedFileSuccess = { name: testValue, size: 20000 };
const maxFileFail = { name: testValue, size: 20000000 };
const minFileFail = { name: testValue, size: 200 };
const resampledFile = new File([selectedFileSuccess], testValue);

describe('createResampledFile', () => {
  it('should return resampled file object', () => {
    expect(hooks.createResampledFile({
      canvasUrl: 'data:MimETYpe,sOMEUrl',
      filename: testValue,
      mimeType: 'sOmEuiMAge',
    })).toEqual(resampledFile);
  });
});

describe('resampleImage', () => {
  it('should return the resampled url and file', () => {
    const spy = jest.spyOn(hooks, hookKeys.createResampledFile).mockReturnValueOnce(resampledFile);
    const image = document.createElement('img');
    image.height = '800';
    image.width = '800';
    const result = hooks.resampleImage({ image, filename: testValue });
    expect(spy).toHaveBeenCalledWith({
      canvasUrl: 'data:image/png;base64,00',
      filename: testValue,
      mimeType: 'image/png',
    });
    expect(result).toEqual(['data:image/png;base64,00', resampledFile]);
  });
});

describe('checkValidDimensions', () => {
  it('returns false for images less than min width and min height', () => {
    expect(hooks.checkValidDimensions({ width: 500, height: 281 })).toEqual(false);
  });
  it('returns false for images that do not have a 16:9 aspect ratio', () => {
    expect(hooks.checkValidDimensions({ width: 800, height: 800 })).toEqual(false);
  });
  it('returns true for images that have a 16:9 aspect ratio and larger than min width/height', () => {
    expect(hooks.checkValidDimensions({ width: 1280, height: 720 })).toEqual(true);
  });
});

describe('checkValidSize', () => {
  const onSizeFail = jest.fn();
  it('returns false for files over the maximum size', () => {
    expect(hooks.checkValidSize({ file: maxFileFail, onSizeFail })).toEqual(false);
    expect(onSizeFail).toHaveBeenCalled();
  });
  it('returns false for files under the minimum size', () => {
    expect(hooks.checkValidSize({ file: minFileFail, onSizeFail })).toEqual(false);
  });
  it('returns true for valid file size', () => {
    expect(hooks.checkValidSize({ file: selectedFileSuccess, onSizeFail })).toEqual(true);
  });
});

describe('deleteThumbnail', () => {
  it('removes the thumbnail and uploads a blank one, without showing it', () => {
    const updateField = jest.fn();
    const uploadThumbnail = jest.fn();
    hooks.deleteThumbnail({ updateField, uploadThumbnail })();
    expect(updateField).toHaveBeenCalledWith({ thumbnail: null });
    expect(uploadThumbnail).toHaveBeenCalledWith({
      thumbnail: expect.any(File),
      emptyCanvas: expect.anything(),
    });
    expect(uploadThumbnail.mock.calls[0][0].thumbnail.name).toEqual('blankThumbnail.png');
  });
});
