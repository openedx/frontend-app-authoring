import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import { render, screen, initializeMocks } from '@src/testUtils';
import userEvent from '@testing-library/user-event';
import * as tinyMCEKeys from '../../data/constants/tinyMCE';
import { ImageUploadModalInternal as ImageUploadModal, hooks, propsString } from '.';
import * as tinyMceHooks from '../TinyMceWidget/hooks';

const settings = {
  altText: 'aLt tExt',
  isDecorative: false,
  dimensions: {
    width: 2022,
    height: 1619,
  },
  classList: [],
};

// The settings modal stands in with two buttons, so tests can drive the callbacks this component hands it.
const mockImageSettingsModal = ({ close, saveToEditor }) => (
  <div data-testid="image-settings-modal">
    <button type="button" onClick={close}>Close settings</button>
    <button type="button" onClick={() => saveToEditor(settings)}>Save settings</button>
  </div>
);
const mockSelectImageModal = () => <div data-testid="select-image-modal" />;
jest.mock('./ImageSettingsModal', () => (props) => mockImageSettingsModal(props));
jest.mock('./SelectImageModal', () => () => mockSelectImageModal());

const mockImage = {
  displayName: 'DALL·E 2023-03-10.png',
  contentType: 'image/png',
  dateAdded: 1682009100000,
  url: '/asset-v1:TestX+Test01+Test0101+type@asset+block@DALL_E_2023-03-10.png',
  externalUrl: 'http://localhost:18000/asset-v1:TestX+Test01+Test0101+type@asset+block@DALL_E_2023-03-10.png',
  portableUrl: '/static/DALL_E_2023-03-10.png',
  thumbnail: '/asset-v1:TestX+Test01+Test0101+type@thumbnail+block@DALL_E_2023-03-10.jpg',
  locked: false,
  staticFullUrl:
    '/assets/courseware/v1/af2bf9ac70804e54c534107160a8e51e/asset-v1:TestX+Test01+Test0101+type@asset+block@DALL_E_2023-03-10.png',
  id: 'asset-v1:TestX+Test01+Test0101+type@asset+block@DALL_E_2023-03-10.png',
  width: 100,
  height: 150,
};

let mockImagesRef = { current: [mockImage] };

describe('ImageUploadModal', () => {
  beforeEach(() => {
    mockImagesRef = { current: [mockImage] };
  });

  describe('hooks', () => {
    describe('imgTag', () => {
      // The configured LMS is stripped off the front, leaving the relative URL.
      const selection = { externalUrl: `${getSiteConfig().lmsBaseUrl}uRl.cOm` };
      const url = 'uRl.cOm';
      const expected = {
        src: url,
        alt: settings.altText,
        width: settings.dimensions.width,
        height: settings.dimensions.height,
        class: '',
      };
      const testImgTag = ({ expected, settings }) => {
        const output = hooks.imgTag({
          settings,
          selection,
          editorType: 'tinyMCE',
          isLibrary: true,
        });
        expect(output).toEqual(`<img ${propsString(expected)} />`);
      };
      test.each([
        [settings, expected],
        [{ ...settings, isDecorative: true }, { ...expected, alt: '' }],
        [{ ...settings, classList: [] }, { ...expected }],
        [{ ...settings, classList: null }, { ...expected }],
        [{ ...settings, classList: undefined }, { ...expected }],
        [{ ...settings, classList: ['class1', 'class2'] }, { ...expected, class: 'class1 class2' }],
        [{ ...settings, title: 'some title' }, { ...expected, title: 'some title' }],
      ])('It returns a html string which matches an image tag', (settings, expected) => {
        testImgTag({ settings, expected });
      });
    });
    describe('createSaveCallback', () => {
      const updateImageDimensionsSpy = jest.spyOn(tinyMceHooks, 'updateImageDimensions');
      const close = jest.fn();
      const execCommandMock = jest.fn();
      const editorRef = { current: { some: 'dATa', execCommand: execCommandMock } };
      const setSelection = jest.fn();
      const selection = { externalUrl: 'sOmEuRl.cOm' };
      const images = mockImagesRef;
      let output;
      const newImage = {
        altText: settings.altText,
        externalUrl: selection.externalUrl,
        width: settings.dimensions.width,
        height: settings.dimensions.height,
      };

      beforeEach(() => {
        output = hooks.createSaveCallback({
          close,
          settings,
          images,
          editorRef,
          setSelection,
          selection,
        });
      });
      afterEach(() => {
        jest.clearAllMocks();
      });
      test(
        `It creates a callback, that when called, inserts to the editor, sets the selection to the current element,
        adds new image to the images ref, and calls close`,
        () => {
          const imgTagResult = '<img src="sOmEuRl.cOm" alt="aLt tExt" width="2022" height="1619" class="" />';

          expect(execCommandMock).not.toBeCalled();
          expect(setSelection).not.toBeCalled();
          expect(close).not.toBeCalled();
          expect(images.current).toEqual([mockImage]);

          output(settings);

          expect(execCommandMock).toBeCalledWith(
            tinyMCEKeys.commands.insertContent,
            false,
            imgTagResult,
          );
          expect(setSelection).toBeCalledWith(newImage);
          expect(updateImageDimensionsSpy.mock.calls.length).toBe(1);
          expect(updateImageDimensionsSpy).toBeCalledWith({
            images: [mockImage],
            url: selection.externalUrl,
            width: settings.dimensions.width,
            height: settings.dimensions.height,
          });
          expect(updateImageDimensionsSpy.mock.results[0].value.foundMatch).toBe(false);
          expect(images.current).toEqual([mockImage, newImage]);
          expect(close).toBeCalled();
          expect(setSelection).toBeCalledWith(null);
        },
      );
    });
    describe('onClose', () => {
      it('takes and calls clearSelection and close callbacks', () => {
        const clearSelection = jest.fn();
        const close = jest.fn();
        hooks.onClose({ clearSelection, close })();
        expect(clearSelection).toHaveBeenCalled();
        expect(close).toHaveBeenCalled();
      });
    });
  });

  describe('component', () => {
    let props;
    beforeEach(() => {
      initializeMocks();
      props = {
        editorRef: { current: { execCommand: jest.fn() } },
        isOpen: false,
        close: jest.fn().mockName('props.close'),
        clearSelection: jest.fn().mockName('props.clearSelection'),
        selection: { some: 'images', externalUrl: 'sOmEuRl.cOm' },
        setSelection: jest.fn().mockName('props.setSelection'),
        images: {
          current: [mockImage],
        },
      };
    });
    test('shows the settings modal when an image is selected', () => {
      render(<ImageUploadModal {...props} selection={{ externalUrl: 'url.url' }} />);
      expect(screen.getByTestId('image-settings-modal')).toBeInTheDocument();
      expect(screen.queryByTestId('select-image-modal')).not.toBeInTheDocument();
    });
    test('shows the image picker when the selection has no externalUrl', () => {
      render(<ImageUploadModal {...props} selection={{}} />);
      expect(screen.getByTestId('select-image-modal')).toBeInTheDocument();
    });
    test('shows the image picker when nothing is selected', () => {
      render(<ImageUploadModal {...props} selection={null} />);
      expect(screen.getByTestId('select-image-modal')).toBeInTheDocument();
    });
    test('closing the settings modal clears the selection and closes', async () => {
      const user = userEvent.setup();
      render(<ImageUploadModal {...props} />);
      await user.click(screen.getByRole('button', { name: 'Close settings' }));
      expect(props.clearSelection).toHaveBeenCalled();
      expect(props.close).toHaveBeenCalled();
    });
    test('saving the settings inserts the image into the editor and closes', async () => {
      const user = userEvent.setup();
      render(<ImageUploadModal {...props} />);
      await user.click(screen.getByRole('button', { name: 'Save settings' }));
      expect(props.editorRef.current.execCommand).toHaveBeenCalledWith(
        tinyMCEKeys.commands.insertContent,
        false,
        '<img src="sOmEuRl.cOm" alt="aLt tExt" width="2022" height="1619" class="" />',
      );
      expect(props.close).toHaveBeenCalled();
      expect(props.setSelection).toHaveBeenLastCalledWith(null);
    });
  });
  describe('propsString', () => {
    it('escapes double quotes in attribute values', () => {
      expect(propsString({ alt: 'some "quoted" text' })).toEqual('alt="some &quot;quoted&quot; text"');
    });
  });
});
