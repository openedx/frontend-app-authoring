import React from 'react';
import { getSiteConfig, mergeSiteConfig } from '@openedx/frontend-base';

import { getAuthoringPath } from '@src/paths';
import {
  fireEvent,
  initializeMocks,
  render as baseRender,
  screen,
} from '@src/testUtils';

import { getUploadAssetsUrl } from './data/api';
import messages from './messages';
import CourseUploadImage from '.';

const courseId = 'course-v1:edX+M12+2T2023';
const onChangeMock = jest.fn();
const render = (props) =>
  baseRender(<CourseUploadImage {...props} />, {
    path: '/course/:courseId/settings/details',
    params: { courseId },
  });

const props = {
  label: 'foo-label-field',
  customHelpText: 'custom-help-text',
  assetImagePath: '/asset-v1:edX+M12+2T2023+type@asset+block@image_1.png',
  imageNameField: 'cardImageName',
  assetImageField: 'cardImageAssetPath',
  identifierFieldText: 'some identified field',
  showImageBodyText: true,
  customInputPlaceholder: 'custom-input-placeholder',
  onChange: onChangeMock,
};

describe('<CourseUploadImage />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders successfully', () => {
    const { getByText, getByPlaceholderText } = render(props);
    expect(getByText(props.label)).toBeInTheDocument();
    expect(getByText(props.customHelpText)).toBeInTheDocument();
    expect(getByPlaceholderText(props.customInputPlaceholder)).toBeInTheDocument();
  });

  it('should call onChange if input value changed', async () => {
    const { getByPlaceholderText } = render(props);
    const input = getByPlaceholderText(props.customInputPlaceholder);
    fireEvent.change(input, { target: { value: '/assets' } });
    expect(onChangeMock).toHaveBeenCalledWith(
      '/assets',
      props.assetImageField,
    );
  });

  it('should change body text if input cleared', () => {
    const initialProps = { ...props, assetImagePath: '' };
    const { getByText } = render(initialProps);
    expect(
      getByText(messages.uploadImageEmpty.defaultMessage),
    ).toBeInTheDocument();
  });

  it('should hide body text if showImageBodyText disabled', () => {
    const initialProps = { ...props, showImageBodyText: false };
    const { queryAllByText } = render(initialProps);
    expect(queryAllByText(messages.uploadImageEmpty.defaultMessage).length).toBe(0);
    expect(queryAllByText(messages.uploadImageBodyFilled.defaultMessage).length).toBe(0);
  });

  it('shows the image from the LMS', () => {
    render(props);
    expect(screen.getByRole('img', { name: messages.uploadImageDropzoneAlt.defaultMessage })).toHaveAttribute(
      'src',
      new URL(props.assetImagePath, getSiteConfig().lmsBaseUrl).href,
    );
  });

  it('links to the course\'s Files page in this app', () => {
    render(props);
    const link = screen.getByRole('link', { name: messages.uploadImageFilesAndUploads.defaultMessage });
    expect(link).toHaveAttribute('href', getAuthoringPath(`/course/${courseId}/assets`));
    expect(link).toHaveAttribute('target', '_blank');
  });
});

describe('getUploadAssetsUrl', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it.each([
    ['https://studio.example.com', 'https://studio.example.com/assets/course-v1:a+b+c/'],
    ['https://studio.example.com/', 'https://studio.example.com/assets/course-v1:a+b+c/'],
    ['https://example.com/studio', 'https://example.com/studio/assets/course-v1:a+b+c/'],
    ['https://example.com/studio/', 'https://example.com/studio/assets/course-v1:a+b+c/'],
  ])('builds the upload endpoint from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getUploadAssetsUrl('course-v1:a+b+c').href).toBe(expected);
  });
});
