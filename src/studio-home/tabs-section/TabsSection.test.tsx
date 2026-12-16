import { Routes, Route, useLocation } from 'react-router-dom';
import { mergeAppConfig } from '@openedx/frontend-base';

import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { userEvent } from '@testing-library/user-event';
import { mockGetContentLibraryV2List } from '@src/library-authoring/data/api.mocks';
import contentLibrariesListV2 from '@src/library-authoring/__mocks__/contentLibrariesListV2';
import {
  initializeMocks,
  render as baseRender,
  fireEvent,
  screen,
  waitFor,
} from '@src/testUtils';
import messages from '../messages';
import tabMessages from './messages';
import TabsSection from '.';
import { CourseListProvider } from './courses-tab/CourseListContext';
import {
  generateGetStudioHomeDataApiResponse,
  generateGetStudioCoursesApiResponseV2,
} from '../factories/mockApiResponses';
import { appId } from '@src/constants';
import { getStudioHomeApiUrl, getStudioHomeCoursesV2ApiUrl } from '../data/api';

const { studioShortName } = studioHomeMock;

let axiosMock;
const courseApiLinkV2 = getStudioHomeCoursesV2ApiUrl();

const tabSectionComponent = (overrideProps) => (
  <CourseListProvider>
    <TabsSection
      showNewCourseContainer={false}
      onClickNewCourse={() => {}}
      isShowProcessing
      librariesV2Enabled
      {...overrideProps}
    />
  </CourseListProvider>
);

const LocationDisplay = () => {
  const location = useLocation();

  return <div data-testid="location-display">{location.pathname}</div>;
};

const render = (overrideProps = {}) =>
  baseRender(
    <>
      <Routes>
        <Route
          path="/home"
          element={tabSectionComponent(overrideProps)}
        />
        <Route
          path="/libraries"
          element={tabSectionComponent(overrideProps)}
        />
      </Routes>
      <LocationDisplay />
    </>,
    { routerProps: { initialEntries: ['/home'] } },
  );

describe('<TabsSection />', () => {
  beforeEach(() => {
    const newMocks = initializeMocks();
    axiosMock = newMocks.axiosMock;
    mockGetContentLibraryV2List.applyMock();
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, generateGetStudioHomeDataApiResponse());
  });

  it('should render all tabs correctly', async () => {
    render();

    expect(screen.getByRole('tab', { name: tabMessages.coursesTabTitle.defaultMessage })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: tabMessages.librariesTabTitle.defaultMessage })).toBeInTheDocument();
  });

  it('should not render libraries tab and default to courses when librariesV2Enabled is false', async () => {
    render({ librariesV2Enabled: false });

    expect(screen.getByRole('tab', { name: tabMessages.coursesTabTitle.defaultMessage })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: tabMessages.librariesTabTitle.defaultMessage })).not.toBeInTheDocument();

    const locationDisplay = screen.getByTestId('location-display');
    expect(locationDisplay).toHaveTextContent('/home');
  });

  describe('course tab', () => {
    it('should render specific course details', async () => {
      const data = generateGetStudioCoursesApiResponseV2();
      axiosMock.onGet(courseApiLinkV2).reply(200, data);
      render();

      expect(await screen.findByText(studioHomeMock.courses[0].displayName)).toBeVisible();

      expect(screen.getByText(
        `${studioHomeMock.courses[0].org} / ${studioHomeMock.courses[0].number} / ${studioHomeMock.courses[0].run}`,
      )).toBeVisible();
    });

    it('should render default sections when courses are empty', async () => {
      const data = generateGetStudioCoursesApiResponseV2();
      data.results.courses = [];
      axiosMock.onGet(courseApiLinkV2).reply(200, data);

      render();

      expect(await screen.findByText(`Are you staff on an existing ${studioShortName} course?`)).toBeInTheDocument();

      expect(screen.getByText(messages.defaultSection_1_Description.defaultMessage)).toBeInTheDocument();

      expect(screen.getByRole('button', { name: messages.defaultSection_2_Title.defaultMessage })).toBeInTheDocument();

      expect(screen.getByText(messages.defaultSection_2_Description.defaultMessage)).toBeInTheDocument();
    });

    it('should render course fetch failure alert', async () => {
      axiosMock.onGet(courseApiLinkV2).reply(404);
      render();

      expect(await screen.findByText(tabMessages.courseTabErrorMessage.defaultMessage)).toBeVisible();
    });

    it('should render pagination when there are courses', async () => {
      axiosMock.onGet(courseApiLinkV2).reply(200, generateGetStudioCoursesApiResponseV2());
      render();
      const data = generateGetStudioCoursesApiResponseV2();
      const coursesLength = data.results.courses.length;
      const totalItems = data.count;
      const paginationInfoText = `Showing ${coursesLength} of ${totalItems}`;

      expect(await screen.findByText(studioHomeMock.courses[0].displayName)).toBeVisible();

      const pagination = screen.getByRole('navigation');
      const paginationInfo = screen.getByTestId('pagination-info');
      expect(paginationInfo.textContent).toContain(paginationInfoText);
      expect(pagination).toBeVisible();
    });

    it('should load the selected page', async () => {
      const user = userEvent.setup();
      axiosMock.onGet(courseApiLinkV2).reply(200, generateGetStudioCoursesApiResponseV2());
      render();
      await screen.findByText(studioHomeMock.courses[0].displayName);

      await user.click(screen.getByRole('button', { name: /next/i }));

      await waitFor(() => {
        expect(axiosMock.history.get.some(
          (req) => req.url === courseApiLinkV2 && req.params.page === 2,
        )).toBe(true);
      });
    });

    it('should not render pagination when there are not courses', async () => {
      const data = generateGetStudioCoursesApiResponseV2();
      data.results.courses = [];
      axiosMock.onGet(courseApiLinkV2).reply(200, data);
      render();

      await screen.findByText(`Are you staff on an existing ${studioShortName} course?`);
      const pagination = screen.queryByRole('navigation');
      expect(pagination).not.toBeInTheDocument();
    });

    it('should set the url path to home when switching away then back to courses tab', async () => {
      const data = generateGetStudioCoursesApiResponseV2();
      data.results.courses = [];
      axiosMock.onGet(courseApiLinkV2).reply(200, data);
      render();

      const firstLocationDisplay = await screen.findByTestId('location-display');
      expect(firstLocationDisplay).toHaveTextContent('/home');

      const librariesTab = screen.getByRole('tab', { name: tabMessages.librariesTabTitle.defaultMessage });
      fireEvent.click(librariesTab);

      expect(librariesTab).toHaveClass('active');
      const secondLocationDisplay = await screen.findByTestId('location-display');
      expect(secondLocationDisplay).toHaveTextContent('/libraries');

      const coursesTab = screen.getByRole('tab', { name: tabMessages.coursesTabTitle.defaultMessage });
      fireEvent.click(coursesTab);

      expect(coursesTab).toHaveClass('active');
      const thirdLocationDisplay = await screen.findByTestId('location-display');
      expect(thirdLocationDisplay).toHaveTextContent('/home');
    });
  });

  describe('taxonomies tab', () => {
    it('should not show taxonomies tab on page if not enabled', async () => {
      mergeAppConfig(appId, {
        ENABLE_TAGGING_TAXONOMY_PAGES: 'false',
      });

      render();

      await screen.findByText(tabMessages.coursesTabTitle.defaultMessage);
      expect(screen.queryByText(tabMessages.taxonomiesTabTitle.defaultMessage)).toBeNull();
    });

    it('should redirect to taxonomies page', async () => {
      mergeAppConfig(appId, {
        ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
      });

      render();

      const taxonomiesTab = await screen.findByText(tabMessages.taxonomiesTabTitle.defaultMessage);
      fireEvent.click(taxonomiesTab);

      const locationDisplay = await screen.findByTestId('location-display');
      expect(locationDisplay).toHaveTextContent('/taxonomies');
    });
  });

  describe('library tab', () => {
    beforeEach(async () => {
      axiosMock.onGet(courseApiLinkV2).reply(200, generateGetStudioCoursesApiResponseV2());
    });

    it('should switch to Libraries tab and render specific v2 library details', async () => {
      render();

      const librariesTab = await screen.findByRole('tab', { name: tabMessages.librariesTabTitle.defaultMessage });
      fireEvent.click(librariesTab);

      expect(librariesTab).toHaveClass('active');

      await screen.findByText('Showing 2 of 2');

      expect(screen.getByText(contentLibrariesListV2.results[0].title)).toBeVisible();
      expect(screen.getByText(
        `${contentLibrariesListV2.results[0].org} / ${contentLibrariesListV2.results[0].slug}`,
      )).toBeVisible();

      expect(screen.getByText(contentLibrariesListV2.results[1].title)).toBeVisible();
      expect(screen.getByText(
        `${contentLibrariesListV2.results[1].org} / ${contentLibrariesListV2.results[1].slug}`,
      )).toBeVisible();
    });

    it('should show a "not found" message if no v2 libraries were loaded', async () => {
      mockGetContentLibraryV2List.applyMockEmpty();
      render();

      const librariesTab = await screen.findByRole('tab', { name: tabMessages.librariesTabTitle.defaultMessage });
      fireEvent.click(librariesTab);

      expect(librariesTab).toHaveClass('active');

      expect(
        await screen.findByText(
          tabMessages.librariesV2TabLibraryNotFoundAlertMessage.defaultMessage,
        ),
      ).toBeVisible();
    });

    it('should render v2 libraries fetch failure alert', async () => {
      mockGetContentLibraryV2List.applyMockError();
      render();
      const user = userEvent.setup();

      const librariesTab = await screen.findByRole('tab', { name: tabMessages.librariesTabTitle.defaultMessage });
      await user.click(librariesTab);

      expect(librariesTab).toHaveClass('active');

      expect(
        await screen.findByText(
          tabMessages.librariesTabErrorMessage.defaultMessage,
        ),
      ).toBeVisible();
    });
  });
});
