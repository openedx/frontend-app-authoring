import userEvent from '@testing-library/user-event';
import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';

import app from '@src/app';
import {
  initializeMocks,
  render as testRender,
  screen,
} from '@src/testUtils';

import { LibraryProvider } from '../common/context/LibraryContext';
import {
  mockContentLibrary,
  mockGetCourseImports,
} from '../data/api.mocks';
import { type CourseImport } from '../data/api';
import { ImportedCourseCard } from './ImportedCourseCard';

mockContentLibrary.applyMock();
const { libraryId } = mockContentLibrary;

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const render = (courseImport: CourseImport) => (
  testRender(
    <ImportedCourseCard courseImport={courseImport} />,
    {
      extraWrapper: ({ children }: { children: React.ReactNode; }) => (
        <LibraryProvider libraryId={mockContentLibrary.libraryId}>
          {children}
        </LibraryProvider>
      ),
      path: '/libraries/:libraryId/import-course',
      params: { libraryId },
    },
  )
);

describe('<ImportedCourseCard>', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('should render a card for a successful import', () => {
    const { succeedImport } = mockGetCourseImports;
    render(succeedImport);
    expect(screen.getByText(succeedImport.source.displayName)).toBeInTheDocument();
    expect(screen.getByText(/100% Imported/)).toBeInTheDocument();

    const courseLink = screen.getByRole('link', { name: succeedImport.source.displayName });
    expect(courseLink).toHaveAttribute('href', `/course/${succeedImport.source.key}`);
  });

  it('should render a card for a successful import with a collection', async () => {
    const { succeedImportWithCollection } = mockGetCourseImports;
    render(succeedImportWithCollection);
    expect(screen.getByText(succeedImportWithCollection.source.displayName)).toBeInTheDocument();
    expect(screen.getByText(/100% Imported/)).toBeInTheDocument();

    const courseLink = screen.getByRole('link', { name: succeedImportWithCollection.source.displayName });
    expect(courseLink).toHaveAttribute('href', `/course/${succeedImportWithCollection.source.key}`);

    const collectionLink = await screen.findByText(succeedImportWithCollection.targetCollection.title);
    await userEvent.click(collectionLink);
    expect(mockNavigate).toHaveBeenCalledWith(
      {
        pathname: `/library/${libraryId}/collection/${succeedImportWithCollection.targetCollection.key}`,
        search: '',
      },
    );
  });

  it('should render a card for a failed import', () => {
    const { failImport } = mockGetCourseImports;
    render(failImport);
    expect(screen.getByText(failImport.source.displayName)).toBeInTheDocument();
    expect(screen.getByText('Import Failed')).toBeInTheDocument();

    const courseLink = screen.getByRole('link', { name: failImport.source.displayName });
    expect(courseLink).toHaveAttribute('href', `/course/${failImport.source.key}`);
  });

  it('should render a card for an in-progress import', () => {
    const { inProgressImport } = mockGetCourseImports;
    render(inProgressImport);
    expect(screen.getByText(inProgressImport.source.displayName)).toBeInTheDocument();
    expect(screen.getByText(/50% Imported/)).toBeInTheDocument();

    const courseLink = screen.getByRole('link', { name: inProgressImport.source.displayName });
    expect(courseLink).toHaveAttribute('href', `/course/${inProgressImport.source.key}`);
  });

  it('links to the import\'s details page', () => {
    const { succeedImport } = mockGetCourseImports;
    render(succeedImport);

    expect(screen.getByRole('link', { name: 'Navigate to course' })).toHaveAttribute(
      'href',
      `/library/${libraryId}/import/${succeedImport.source.key}/${succeedImport.taskUuid}`,
    );
  });

  describe('in a site that serves Authoring at /authoring, under /site', () => {
    const renderInSite = (courseImport: CourseImport) => {
      setSiteConfig({ ...getSiteConfig(), apps: [app] });
      return testRender(
        <ImportedCourseCard courseImport={courseImport} />,
        {
          extraWrapper: ({ children }: { children: React.ReactNode; }) => (
            <LibraryProvider libraryId={libraryId}>
              {children}
            </LibraryProvider>
          ),
          path: '/authoring/library/:libraryId/import',
          routerProps: {
            basename: '/site',
            initialEntries: [`/site/authoring/library/${libraryId}/import`],
          },
        },
      );
    };

    it('links to the course, in a new tab, through the router', () => {
      const { succeedImport } = mockGetCourseImports;
      renderInSite(succeedImport);

      const courseLink = screen.getByRole('link', { name: succeedImport.source.displayName });
      expect(courseLink).toHaveAttribute('href', `/site/authoring/course/${succeedImport.source.key}`);
      expect(courseLink).toHaveAttribute('target', '_blank');
    });

    it('links to the import\'s details page through the router', () => {
      const { succeedImport } = mockGetCourseImports;
      renderInSite(succeedImport);

      expect(screen.getByRole('link', { name: 'Navigate to course' })).toHaveAttribute(
        'href',
        `/site/authoring/library/${libraryId}/import/${succeedImport.source.key}/${succeedImport.taskUuid}`,
      );
    });
  });
});
