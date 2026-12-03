import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
} from '@src/testUtils';
import * as urls from '@src/editors/data/services/cms/urls';
import {
  courseId,
  libraryId,
  renderWithVideoEditor,
  studioEndpointUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import LicenseWidget from '.';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
const courseDetailsUrl = urls.courseDetailsUrl({ studioEndpointUrl, learningContextId: courseId });

describe('LicenseWidget', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('shows the course license, and offers to add one for the video', async () => {
    axiosMock.onGet(courseDetailsUrl).reply(200, { license: 'all-rights-reserved' });
    renderWithVideoEditor(<LicenseWidget />);
    expect(screen.getByText('License')).toBeInTheDocument();
    expect(await screen.findByRole('combobox')).toBeDisabled();
    expect(screen.getAllByText('All Rights Reserved').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Add a license for this video' })).toBeInTheDocument();
  });

  it('adds a license for the video', async () => {
    axiosMock.onGet(courseDetailsUrl).reply(200, {});
    renderWithVideoEditor(<LicenseWidget />);
    fireEvent.click(screen.getByRole('button', { name: 'Add a license for this video' }));
    expect(await screen.findByRole('combobox')).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Add a license for this video' })).not.toBeInTheDocument();
  });

  it('shows the video license of a library video', () => {
    renderWithVideoEditor(<LicenseWidget />, {
      learningContextId: libraryId,
      videoState: { licenseType: 'all-rights-reserved', licenseDetails: {} },
    });
    expect(screen.getByText('License')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Add a license for this video' })).not.toBeInTheDocument();
  });
});
