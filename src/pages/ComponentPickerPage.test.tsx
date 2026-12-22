import { Helmet } from 'react-helmet';
import { getSiteConfig } from '@openedx/frontend-base';

import mockResult from '@src/library-authoring/__mocks__/library-search.json';
import { mockContentLibrary, mockGetContentLibraryV2List } from '@src/library-authoring/data/api.mocks';
import { mockContentSearchConfig, mockSearchResult } from '@src/search-manager/data/api.mock';
import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';

import { ComponentPickerPage, MultipleComponentPickerPage } from './ComponentPickerPage';

jest.mock('@src/studio-home/hooks', () => ({
  useStudioHome: () => ({
    isLoadingPage: false,
    isFailedLoadingPage: false,
    librariesV2Enabled: true,
  }),
}));
mockContentLibrary.applyMock();
mockContentSearchConfig.applyMock();

describe.each([
  ['component-picker', ComponentPickerPage],
  ['component-picker/multiple', MultipleComponentPickerPage],
])('%s', (path, Page) => {
  beforeEach(() => {
    initializeMocks();
    mockSearchResult({ ...mockResult });
  });

  it('sets the document title', async () => {
    mockGetContentLibraryV2List.applyMock();
    render(<Page />, { path, routerProps: { initialEntries: [`/${path}?variant=published`] } });

    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(`Add library content | ${getSiteConfig().siteName}`);
    });
  });

  it('has one main landmark while loading the libraries', async () => {
    mockGetContentLibraryV2List.applyMockLoading();
    render(<Page />, { path, routerProps: { initialEntries: [`/${path}?variant=published`] } });

    const spinner = await screen.findByText('Loading...');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(spinner);
  });

  it('has one main landmark around the library it shows', async () => {
    mockGetContentLibraryV2List.applyMock();
    render(<Page />, { path, routerProps: { initialEntries: [`/${path}?variant=published`] } });

    fireEvent.click(await screen.findByDisplayValue(/lib:sampletaxonomyorg1:tl1/i));

    const back = await screen.findByText(/Change Library/i);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(back);
  });
});
