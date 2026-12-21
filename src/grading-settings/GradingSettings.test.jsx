import { getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';
import {
  act,
  defaultUser,
  fireEvent,
  render,
  screen,
  initializeMocks,
  waitFor,
} from '@src/testUtils';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { getCourseDetailsUrl, getCourseSettingsApiUrl } from '@src/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { useCourseUserPermissions } from '@src/authz/hooks';

import gradingSettings from './__mocks__/gradingSettings';
import assignmentMessages from './assignment-section/messages';
import { getGradingSettingsApiUrl, getAuthoringGradingApiUrl } from './data/api';
import * as apiHooks from './data/apiHooks';
import GradingSettings from './GradingSettings';
import messages from './messages';

jest.mock('@src/authz/hooks', () => ({
  useCourseUserPermissions: jest.fn().mockReturnValue({
    isLoading: false,
    canViewGradingSettings: true,
    canEditGradingSettings: true,
  }),
}));

const courseId = '123';
let axiosMock;

const RootWrapper = () => (
  <CourseAuthoringProvider courseId={courseId}>
    <GradingSettings />
  </CourseAuthoringProvider>
);

describe('<GradingSettings />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();

    // jsdom doesn't implement scrollTo; mock to avoid noisy console errors.
    Object.defineProperty(window, 'scrollTo', { value: jest.fn(), writable: true });

    axiosMock = mocks.axiosMock;
    axiosMock
      .onGet(getGradingSettingsApiUrl(courseId))
      .reply(200, gradingSettings);
    axiosMock
      .onPatch(getAuthoringGradingApiUrl(courseId))
      .reply(200, {});
    axiosMock.onGet(getCourseSettingsApiUrl(courseId))
      .reply(200, {});
    render(<RootWrapper />);
  });

  function testSaving() {
    const saveBtn = screen.getByText(messages.buttonSaveText.defaultMessage);
    expect(saveBtn).toBeInTheDocument();
    fireEvent.click(saveBtn);
    expect(screen.getByText(messages.buttonSavingText.defaultMessage)).toBeInTheDocument();
  }

  function setOnlineStatus(isOnline) {
    jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);
    act(() => {
      window.dispatchEvent(new window.Event(isOnline ? 'online' : 'offline'));
    });
  }

  it('should render without errors', async () => {
    const gradingElements = await screen.findAllByText(messages.headingTitle.defaultMessage);
    const gradingTitle = gradingElements[0];
    expect(screen.getByText(messages.headingSubtitle.defaultMessage)).toBeInTheDocument();
    expect(gradingTitle).toBeInTheDocument();
    expect(screen.getByText(messages.policy.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.policiesDescription.defaultMessage)).toBeInTheDocument();
  });

  it('should update segment input value and show save alert', async () => {
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    expect(segmentInputs).toHaveLength(5);
    const segmentInput = segmentInputs[1];
    fireEvent.change(segmentInput, { target: { value: 'Test' } });
    expect(segmentInput).toHaveValue('Test');
    expect(screen.getByTestId('grading-settings-save-alert')).toBeVisible();
  });

  it('should update grading scale segment input value on change and cancel the action', async () => {
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    const segmentInput = segmentInputs[1];
    fireEvent.change(segmentInput, { target: { value: 'Test' } });
    fireEvent.click(screen.getByText(messages.buttonCancelText.defaultMessage));
    expect(segmentInput).toHaveValue('a');
  });

  it('should save segment input changes and display saving message', async () => {
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    const segmentInput = segmentInputs[1];
    fireEvent.change(segmentInput, { target: { value: 'Test' } });
    testSaving();
  });

  it('should show success alert and hide save prompt after successful save', async () => {
    // Trigger change to show save prompt
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    const segmentInput = segmentInputs[2];
    fireEvent.change(segmentInput, { target: { value: 'PatchTest' } });
    // Click save and verify pending state appears
    const saveBtnInitial = screen.getByText(messages.buttonSaveText.defaultMessage);
    fireEvent.click(saveBtnInitial);
    expect(screen.getByText(messages.buttonSavingText.defaultMessage)).toBeInTheDocument();
    // Wait for success alert to appear (mutation success)
    const successAlert = await screen.findByText(messages.alertSuccess.defaultMessage);
    expect(successAlert).toBeVisible();
    // Pending label should disappear and save prompt should be hidden (button removed)
    expect(screen.queryByText(messages.buttonSavingText.defaultMessage)).toBeNull();
    const saveAlert = screen.queryByTestId('grading-settings-save-alert');
    expect(saveAlert).toBeNull();
    // Ensure original save button text is no longer present because the prompt closed
    expect(screen.queryByText(messages.buttonSaveText.defaultMessage)).toBeNull();
  });

  it('should stop saving and show error alert when save fails', async () => {
    axiosMock.onPatch(getAuthoringGradingApiUrl(courseId)).reply(500);
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    fireEvent.change(segmentInputs[1], { target: { value: 'Test' } });
    testSaving();
    await screen.findByText(messages.alertFail.defaultMessage);
    // Give a retry loop time to fire before counting requests.
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 100);
      });
    });
    expect(axiosMock.history.patch).toHaveLength(1);
    expect(screen.getByText(messages.alertFail.defaultMessage)).toBeVisible();
    expect(screen.getByText(messages.buttonSaveText.defaultMessage)).toBeInTheDocument();
  });

  it('should send one request when saving again after a failed save', async () => {
    axiosMock.onPatch(getAuthoringGradingApiUrl(courseId)).reply(500);
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    fireEvent.change(segmentInputs[1], { target: { value: 'Test' } });
    testSaving();
    await screen.findByText(messages.alertFail.defaultMessage);
    axiosMock.onPatch(getAuthoringGradingApiUrl(courseId)).reply(200, {});
    fireEvent.click(screen.getByText(messages.buttonSaveText.defaultMessage));
    await screen.findByText(messages.alertSuccess.defaultMessage);
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 100);
      });
    });
    expect(axiosMock.history.patch).toHaveLength(2);
  });

  it('should hide the save error alert on cancel', async () => {
    axiosMock.onPatch(getAuthoringGradingApiUrl(courseId)).reply(500);
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    fireEvent.change(segmentInputs[1], { target: { value: 'Test' } });
    testSaving();
    await screen.findByText(messages.alertFail.defaultMessage);
    fireEvent.click(screen.getByText(messages.buttonCancelText.defaultMessage));
    await waitFor(() => {
      expect(screen.queryByText(messages.alertFail.defaultMessage)).not.toBeInTheDocument();
    });
  });

  it('should allow saving after deleting an assignment type with an invalid field', async () => {
    const weightInputs = await screen.findAllByTestId('assignment-weight-input');
    fireEvent.change(weightInputs[0], { target: { value: '' } });
    fireEvent.click(screen.getAllByText(assignmentMessages.assignmentDeleteButton.defaultMessage)[0]);
    expect(await screen.findByText(messages.buttonSaveText.defaultMessage)).toBeInTheDocument();
  });

  it('should handle being offline gracefully', async () => {
    setOnlineStatus(false);
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    const segmentInput = segmentInputs[1];
    fireEvent.change(segmentInput, { target: { value: 'Test' } });
    const saveBtn = screen.getByText(messages.buttonSaveText.defaultMessage);
    expect(saveBtn).toBeInTheDocument();
    fireEvent.click(saveBtn);
    expect(screen.getByText(/studio's having trouble saving your work/i)).toBeInTheDocument();
    expect(screen.queryByText(messages.buttonSavingText.defaultMessage)).not.toBeInTheDocument();
    setOnlineStatus(true);
    testSaving();
  });

  it('should display connection error alert when loading is denied', async () => {
    jest.spyOn(apiHooks, 'useGradingSettings').mockReturnValue({ isError: true });
    render(<RootWrapper />);
    expect(screen.getByTestId('connectionErrorAlert')).toBeInTheDocument();
  });
});

describe('<GradingSettings /> permissions', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    const mocks = initializeMocks();
    Object.defineProperty(window, 'scrollTo', { value: jest.fn(), writable: true });
    const { axiosMock: mock } = mocks;
    axiosMock = mock;
    mock.onGet(getGradingSettingsApiUrl(courseId)).reply(200, gradingSettings);
    mock.onPatch(getAuthoringGradingApiUrl(courseId)).reply(200, {});
    mock.onGet(getCourseSettingsApiUrl(courseId)).reply(200, {});
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      canViewGradingSettings: true,
      canEditGradingSettings: true,
    });
  });

  it('should render normally when authz flag is disabled (no regression)', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: false });
    render(<RootWrapper />);
    expect(await screen.findAllByText(messages.headingTitle.defaultMessage)).not.toHaveLength(0);
  });

  it('should render normally when user has view and edit permissions', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    render(<RootWrapper />);
    expect(await screen.findAllByText(messages.headingTitle.defaultMessage)).not.toHaveLength(0);
  });

  it('should show permission denied alert when user lacks view permission', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      canViewGradingSettings: false,
      canEditGradingSettings: false,
    });
    render(<RootWrapper />);
    expect(await screen.findByTestId('permissionDeniedAlert')).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(screen.getByTestId('permissionDeniedAlert'));
  });

  it('sets the page title and renders the whole page as its one main landmark', async () => {
    axiosMock
      .onGet(getCourseDetailsUrl(courseId, defaultUser.username))
      .reply(200, { course_id: courseId, name: 'Demonstration Course' });
    render(<RootWrapper />);

    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(`Grading | Demonstration Course | ${getSiteConfig().siteName}`);
    });
    expect(screen.getAllByRole('main')).toHaveLength(1);
    const main = screen.getByRole('main');
    expect(main).toContainElement(screen.getByText(messages.policy.defaultMessage));
    segmentInputs.forEach((input) => expect(main).toContainElement(input));
    expect(main).toContainElement(document.querySelector('.help-sidebar'));
  });

  it('keeps the main landmark while loading', async () => {
    jest.mocked(useCourseUserPermissions).mockReturnValue({ isLoading: true });
    render(<RootWrapper />);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.queryByText(messages.policy.defaultMessage)).not.toBeInTheDocument();
  });

  it('shows the connection error alert in the page\'s one main landmark', async () => {
    jest.spyOn(apiHooks, 'useGradingSettings').mockReturnValue({ isError: true });
    render(<RootWrapper />);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(screen.getByTestId('connectionErrorAlert'));
  });

  it('should disable inputs when user has view but not edit permission', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      canViewGradingSettings: true,
      canEditGradingSettings: false,
    });
    render(<RootWrapper />);
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    segmentInputs.forEach((input) => expect(input).toBeDisabled());
  });

  it('should disable save button when user lacks edit permission', async () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useCourseUserPermissions).mockReturnValue({
      isLoading: false,
      canViewGradingSettings: true,
      canEditGradingSettings: false,
    });
    render(<RootWrapper />);
    const segmentInputs = await screen.findAllByTestId('grading-scale-segment-input');
    // Trigger a change to show the save alert
    fireEvent.change(segmentInputs[1], { target: { value: 'Test' } });
    const saveBtn = screen.getByTestId('grading-settings-save-alert').querySelector('button[type="button"]:last-child');
    expect(saveBtn).toBeDisabled();
  });
});
