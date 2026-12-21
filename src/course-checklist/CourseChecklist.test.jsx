import { Helmet } from 'react-helmet';
import {
  render,
  screen,
  initializeMocks,
  waitFor,
} from '@src/testUtils';
import '@testing-library/jest-dom';
import { getSiteConfig, mergeAppConfig } from '@openedx/frontend-base';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { getCourseDetailsUrl } from '@src/data/api';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getCourseLaunchApiUrl, getCourseBestPracticesApiUrl } from './data/api';
import {
  courseId,
  generateCourseLaunchData,
  generateCourseBestPracticesData,
} from './factories/mockApiResponses';
import messages from './messages';
import { appId } from '@src/constants';
import CourseChecklist from './index';

let axiosMock;

jest.mock('@src/authz/hooks', () => ({
  useCourseUserPermissions: jest.fn(),
}));

const mockPermissions = (overrides = {}) =>
  jest.mocked(useCourseUserPermissions).mockReturnValue({
    isLoading: false,
    isAuthzEnabled: true,
    canViewChecklists: true,
    ...overrides,
  });

const renderComponent = () => {
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <CourseChecklist />
    </CourseAuthoringProvider>,
  );
};

const mockStore = async (status) => {
  axiosMock.onGet(getCourseLaunchApiUrl(courseId)).reply(status, generateCourseLaunchData());
  axiosMock.onGet(getCourseBestPracticesApiUrl(courseId)).reply(status, generateCourseBestPracticesData());
};

describe('CourseChecklistPage', () => {
  beforeEach(async () => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    mockPermissions();
  });

  it('shows PermissionDeniedAlert when user lacks view checklists permission', async () => {
    mockPermissions({ canViewChecklists: false });
    await mockStore(200);
    renderComponent();
    expect(await screen.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
    expect(screen.queryByText(messages.launchChecklistLabel.defaultMessage)).not.toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(screen.getByTestId('permissionDeniedAlert'));
  });

  it('shows a loading spinner while permissions are loading', async () => {
    mockPermissions({ isLoading: true, canViewChecklists: false });
    await mockStore(200);
    renderComponent();
    expect(await screen.findByRole('status')).toBeInTheDocument();
    expect(screen.queryByTestId('permissionDeniedAlert')).not.toBeInTheDocument();
    expect(screen.queryByText(messages.launchChecklistLabel.defaultMessage)).not.toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('status'));
  });

  it('sets the page title and renders the whole page as its one main landmark', async () => {
    axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, { name: 'Demonstration Course' });
    await mockStore(200);
    renderComponent();

    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(
        `${messages.headingTitle.defaultMessage} | Demonstration Course | ${getSiteConfig().siteName}`,
      );
    });
    expect(screen.getAllByRole('main')).toHaveLength(1);
    const main = screen.getByRole('main');
    expect(main).toContainElement(screen.getByText(messages.headingTitle.defaultMessage));
    expect(main).toContainElement(screen.getByText(messages.launchChecklistLabel.defaultMessage));
  });

  describe('renders', () => {
    describe('if enable_quality prop is true', () => {
      it('two checklist components', async () => {
        await mockStore(200);
        renderComponent();

        expect(screen.getByText(messages.launchChecklistLabel.defaultMessage)).toBeVisible();

        expect(screen.getByText(messages.bestPracticesChecklistLabel.defaultMessage)).toBeVisible();
      });

      describe('an aria-live region with', () => {
        it('an aria-live region', async () => {
          renderComponent();
          const ariaLiveRegion = await screen.findByRole('status');

          expect(ariaLiveRegion).toBeDefined();

          expect(ariaLiveRegion.classList.contains('sr-only')).toBe(true);
        });

        it('correct content when the launch checklist has loaded', async () => {
          await mockStore(404);
          renderComponent();
          expect(await screen.findByText(messages.launchChecklistDoneLoadingLabel.defaultMessage)).toBeInTheDocument();
        });

        it('correct content when the best practices checklist is loading', async () => {
          await mockStore(404);
          renderComponent();
          expect(
            await screen.findByText(messages.bestPracticesChecklistDoneLoadingLabel.defaultMessage),
          ).toBeInTheDocument();
        });
      });
    });
    describe('if enable_quality prop is false', () => {
      beforeEach(() => {
        mergeAppConfig(appId, {
          ENABLE_CHECKLIST_QUALITY: 'false',
        });
      });

      it('one checklist components', async () => {
        renderComponent();
        await mockStore(200);

        expect(screen.getByText(messages.launchChecklistLabel.defaultMessage)).toBeVisible();

        expect(screen.queryByText(messages.bestPracticesChecklistLabel.defaultMessage)).toBeNull();
      });

      describe('an aria-live region with', () => {
        it('correct content when the launch checklist has loaded', async () => {
          await mockStore(404);
          renderComponent();
          expect(await screen.findByText(messages.launchChecklistDoneLoadingLabel.defaultMessage)).toBeInTheDocument();
        });

        it('correct content when the best practices checklist is loading', async () => {
          await mockStore(404);
          renderComponent();
          expect(screen.queryByText(messages.bestPracticesChecklistDoneLoadingLabel.defaultMessage)).toBeNull();
        });
      });
    });

    it('displays an alert and sets status to DENIED when API responds with 403', async () => {
      const courseLaunchApiUrl = getCourseLaunchApiUrl({
        courseId,
        gradedOnly: true,
        validateOras: true,
        all: true,
      });
      axiosMock.onGet(courseLaunchApiUrl).reply(403);

      renderComponent();

      expect(await screen.findByRole('alert')).toBeInTheDocument();
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getByRole('main')).toContainElement(screen.getByRole('alert'));
    });
  });
});
