import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';
import app from '@src/app';
import {
  initializeMocks,
  render as baseRender,
  screen,
  fireEvent,
  findByDeepTextContent,
} from '@src/testUtils';
import { mockFetchIndexDocuments, mockContentSearchConfig } from '@src/search-manager/data/api.mock';

import {
  mockContentLibrary,
  mockGetEntityLinks,
  mockLibraryBlockCreationEntry,
  mockLibraryBlockDraftHistory,
  mockLibraryBlockMetadata,
  mockLibraryBlockPublishHistory,
  mockLibraryBlockPublishHistoryEntries,
  mockXBlockAssets,
  mockXBlockOLX,
} from '../data/api.mocks';
import { LibraryProvider } from '../common/context/LibraryContext';
import { SidebarBodyItemId, SidebarProvider } from '../common/context/SidebarContext';
import ComponentDetails from './ComponentDetails';

mockContentSearchConfig.applyMock();
mockContentLibrary.applyMock();
mockLibraryBlockMetadata.applyMock();
mockLibraryBlockCreationEntry.applyMock();
mockLibraryBlockDraftHistory.applyMock();
mockLibraryBlockPublishHistory.applyMock();
mockLibraryBlockPublishHistoryEntries.applyMock();
mockXBlockAssets.applyMock();
mockXBlockOLX.applyMock();
mockGetEntityLinks.applyMock();
mockFetchIndexDocuments.applyMock();

const {
  libraryId,
} = mockContentLibrary;

const render = (usageKey: string, { rootPath = '', basename = '' } = {}) =>
  baseRender(<ComponentDetails />, {
    path: `${rootPath}/library/${libraryId}/components/${usageKey}`,
    params: { libraryId, selectedItemId: usageKey },
    routerProps: basename
      ? { basename, initialEntries: [`${basename}${rootPath}/library/${libraryId}/components/${usageKey}`] }
      : {},
    extraWrapper: ({ children }) => (
      <LibraryProvider libraryId={libraryId}>
        <SidebarProvider
          initialSidebarItemInfo={{
            id: usageKey,
            type: SidebarBodyItemId.ComponentInfo,
          }}
        >
          {children}
        </SidebarProvider>
      </LibraryProvider>
    ),
  });

describe('<ComponentDetails />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('should render the component details loading', async () => {
    render(mockLibraryBlockMetadata.usageKeyThatNeverLoads);
    expect(await screen.findByText('Loading...')).toBeInTheDocument();
  });

  it('should render the component details error', async () => {
    render(mockLibraryBlockMetadata.usageKeyError404);
    // Metadata and history queries fail silently; the section renders empty without crashing
    expect(await screen.findByText('Component History')).toBeInTheDocument();
    expect(screen.queryByText(/Mocked request failed/)).not.toBeInTheDocument();
  });

  it('should render the component usage', async () => {
    render(mockLibraryBlockMetadata.usageKeyPublished);
    expect(await screen.findByText('Component Usage')).toBeInTheDocument();
    const course1 = await screen.findByText('Course 1');
    expect(course1).toBeInTheDocument();
    fireEvent.click(screen.getByText('Course 1'));

    const course2 = screen.getByText('Course 2');
    expect(course2).toBeInTheDocument();
    fireEvent.click(screen.getByText('Course 2'));

    const links = screen.getAllByRole('link');
    // There are 2 instances in the Unit 1, but only one is shown
    expect(links).toHaveLength(3);
    expect(links[0]).toHaveTextContent('Unit 1');
    expect(links[0]).toHaveAttribute(
      'href',
      '/course/course-v1:org+course1+run/container/block-v1:org+course1+run+type@vertical+block@verticalId1',
    );
    expect(links[1]).toHaveTextContent('Unit 2');
    expect(links[1]).toHaveAttribute(
      'href',
      '/course/course-v1:org+course1+run/container/block-v1:org+course1+run+type@vertical+block@verticalId2',
    );
    expect(links[2]).toHaveTextContent('Problem Bank 3');
    expect(links[2]).toHaveAttribute(
      'href',
      '/course/course-v1:org+course2+run/container/block-v1:org+course2+run+type@itembank+block@itembankId3',
    );
    links.forEach((link) => expect(link).toHaveAttribute('target', '_blank'));
  });

  it('links the component usage to the unit pages through the router, in a site that serves Authoring at /authoring, under /site', async () => {
    setSiteConfig({ ...getSiteConfig(), apps: [app] });
    render(mockLibraryBlockMetadata.usageKeyPublished, { rootPath: '/authoring', basename: '/site' });
    fireEvent.click(await screen.findByText('Course 1'));

    expect(screen.getByRole('link', { name: /Unit 1/ })).toHaveAttribute(
      'href',
      '/site/authoring/course/course-v1:org+course1+run/container/block-v1:org+course1+run+type@vertical+block@verticalId1',
    );
  });

  it('should render the component history', async () => {
    render(mockLibraryBlockMetadata.usageKeyPublished);
    // usageKeyPublished matches usageKeyEmpty in mockLibraryBlockCreationEntry (TEST2 key)
    expect(await findByDeepTextContent(/Author created.*Introduction to Testing 2/i)).toBeInTheDocument();
  });
});
