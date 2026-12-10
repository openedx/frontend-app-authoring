import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import * as urls from '@src/editors/data/services/cms/urls';
import {
  courseId,
  libraryId,
  renderWithVideoEditor,
  studioBaseUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import HandoutWidget from '.';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
const assetsUrl = urls.courseAssets({ learningContextId: courseId });

const pickFile = async (container: HTMLElement, file: File) => {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  await userEvent.upload(input, file);
};

describe('HandoutWidget', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('offers to upload a handout when there is none', () => {
    renderWithVideoEditor(<HandoutWidget />);
    expect(screen.getByText('Handout')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload Handout' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Collapse' })).toBeInTheDocument();
  });

  it('is not shown for library videos', () => {
    renderWithVideoEditor(<HandoutWidget />, { learningContextId: libraryId });
    expect(screen.queryByText('Handout')).not.toBeInTheDocument();
  });

  it('shows the handout name, with a download link and a delete action', async () => {
    const handout = '/asset-v1:Org+TS100+24+type@asset+block@notes.pdf';
    renderWithVideoEditor(<HandoutWidget />, { videoState: { handout } });
    expect(screen.getByText('notes.pdf')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Actions dropdown' }));
    expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('href', `${studioBaseUrl()}${handout}`);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByRole('button', { name: 'Upload Handout' })).toBeInTheDocument();
  });

  it('downloads a /static/ handout from the url Studio resolved', () => {
    const handoutUrl = '/asset-v1:Org+TS100+24+type@asset+block/notes.pdf';
    renderWithVideoEditor(<HandoutWidget />, { videoState: { handout: '/static/notes.pdf', handoutUrl } });
    expect(screen.getByText('notes.pdf')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Actions dropdown' }));
    expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('href', `${studioBaseUrl()}${handoutUrl}`);
  });

  it('uploads a picked file and shows it as the handout', async () => {
    axiosMock.onPost(assetsUrl).reply(200, {
      asset: { url: '/asset-v1:Org+TS100+24+type@asset+block@new.pdf', portable_url: '/static/new.pdf' },
    });
    const { container } = renderWithVideoEditor(<HandoutWidget />);
    await pickFile(container, new File(['x'], 'new.pdf'));
    expect(await screen.findByText('new.pdf')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Actions dropdown' }));
    expect(screen.getByRole('link', { name: 'Download' }))
      .toHaveAttribute('href', `${studioBaseUrl()}/asset-v1:Org+TS100+24+type@asset+block@new.pdf`);
  });

  it('shows an error when the upload fails', async () => {
    axiosMock.onPost(assetsUrl).reply(500);
    const { container } = renderWithVideoEditor(<HandoutWidget />);
    await pickFile(container, new File(['x'], 'new.pdf'));
    await waitFor(() => expect(screen.getByText('Failed to upload handout. Please try again.')).toBeInTheDocument());
  });

  it('refuses files over 20 MB', async () => {
    const { container } = renderWithVideoEditor(<HandoutWidget />);
    const bigFile = new File(['x'], 'big.pdf');
    Object.defineProperty(bigFile, 'size', { value: 20000001 });
    await pickFile(container, bigFile);
    expect(await screen.findByText(/must be 20 MB or less/)).toBeInTheDocument();
    expect(axiosMock.history.post).toHaveLength(0);
  });
});
