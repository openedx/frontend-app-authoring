import ReactDOM from 'react-dom';

import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl } from '@src/studio-home/data/api';
import { studioHomeQueryKeys } from '@src/studio-home/data/apiHooks';
import { getCreateOrRerunCourseUrl, getOrganizationsUrl } from '@src/generic/data/api';
import messages from './messages';
import { CreateOrRerunCourseForm } from '.';

const mockedUsedNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({
    courseId: 'course-id-mock',
  }),
  useNavigate: () => mockedUsedNavigate,
}));

let axiosMock;
let queryClient;
ReactDOM.createPortal = jest.fn(node => node);

const onClickCancelMock = jest.fn();

const props = {
  title: 'Mocked title',
  isCreateNewCourse: true,
  initialValues: {
    displayName: '',
    org: '',
    number: '',
    run: '',
  },
  onClickCancel: onClickCancelMock,
};

const renderComponent = (overrideProps = {}, studioHomeData = studioHomeMock) => {
  axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeData);
  return render(<CreateOrRerunCourseForm {...props} {...overrideProps} />);
};

/** Fill in the form fields that are empty in `props.initialValues`. */
const fillForm = async (user, { withNumber = true } = {}) => {
  await user.type(
    screen.getByPlaceholderText(messages.courseDisplayNamePlaceholder.defaultMessage),
    'foo course name',
  );
  // The organizations come from the Studio Home data (`allowedOrganizations`).
  await user.click(screen.getByText(messages.courseOrgNoOptions.defaultMessage));
  await user.click(await screen.findByText('edx'));
  if (withNumber) {
    await user.type(screen.getByPlaceholderText(messages.courseNumberPlaceholder.defaultMessage), '777');
  }
  await user.type(screen.getByPlaceholderText(messages.courseRunPlaceholder.defaultMessage), '1');
};

describe('<CreateOrRerunCourseForm />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    queryClient = mocks.queryClient;
  });

  it('renders form successfully', async () => {
    renderComponent();

    expect(screen.getByText(props.title)).toBeInTheDocument();
    expect(screen.getByText(messages.courseDisplayNameLabel.defaultMessage)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(messages.courseDisplayNamePlaceholder.defaultMessage)).toBeInTheDocument();

    expect(screen.getByText(messages.courseOrgLabel.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.courseOrgNoOptions.defaultMessage)).toBeInTheDocument();

    expect(screen.getByText(messages.courseNumberLabel.defaultMessage)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(messages.courseNumberPlaceholder.defaultMessage)).toBeInTheDocument();

    expect(screen.getByText(messages.courseRunLabel.defaultMessage)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(messages.courseRunPlaceholder.defaultMessage)).toBeInTheDocument();
  });

  it('renders create course form with help text successfully', async () => {
    renderComponent();
    expect(screen.getByText(messages.courseDisplayNameCreateHelpText.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText('The name of the organization sponsoring the course.', { exact: false }))
      .toBeInTheDocument();
    expect(
      screen.getByText('The unique number that identifies your course within your organization.', { exact: false }),
    ).toBeInTheDocument();
    expect(screen.getByText('The term in which your course will run.', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: messages.createButton.defaultMessage })).toBeInTheDocument();
  });

  it('renders rerun course form with help text successfully', async () => {
    renderComponent({ isCreateNewCourse: false });

    expect(screen.getByText(messages.courseDisplayNameRerunHelpText.defaultMessage)).toBeInTheDocument();
    expect(
      screen.getByText(
        'The name of the organization sponsoring the new course. (This name is often the same as the original organization name.)',
        { exact: false },
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(messages.courseNumberRerunHelpText.defaultMessage)).toBeInTheDocument();
    expect(
      screen.getByText(
        'The term in which the new course will run. (This value is often different than the original course run value.)',
        { exact: false },
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: messages.rerunCreateButton.defaultMessage })).toBeInTheDocument();
  });

  it('should call handleOnClickCancel if button cancel clicked', async () => {
    renderComponent();
    const cancelBtn = screen.getByRole('button', { name: messages.cancelButton.defaultMessage });
    fireEvent.click(cancelBtn);

    expect(onClickCancelMock).toHaveBeenCalled();
  });

  describe('handleOnClickCreate', () => {
    it('should navigate to the new course url, and reload the course list', async () => {
      const user = userEvent.setup();
      const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
      const url = '/course/courseId';
      axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(200, { url });
      renderComponent();

      await fillForm(user);
      await user.click(screen.getByRole('button', { name: messages.createButton.defaultMessage }));

      await waitFor(() => expect(mockedUsedNavigate).toHaveBeenCalledWith(url));
      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({
        display_name: 'foo course name',
        org: 'edx',
        number: '777',
        run: '1',
      });
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: studioHomeQueryKeys.allCoursesV2() });
    });

    it('should navigate to url and destinationCourseKey', async () => {
      const user = userEvent.setup();
      const url = '/course/';
      const destinationCourseKey = 'courseKey';
      axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(200, { url, destinationCourseKey });
      renderComponent();

      await fillForm(user);
      await user.click(screen.getByRole('button', { name: messages.createButton.defaultMessage }));

      await waitFor(() => expect(mockedUsedNavigate).toHaveBeenCalledWith(`${url}${destinationCourseKey}`));
    });

    it('should redirect to /home when re-running a course', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(200, { url: '/course/', destinationCourseKey: 'courseKey' });
      renderComponent({ isCreateNewCourse: false, initialValues: { ...props.initialValues, number: '101' } });

      await fillForm(user, { withNumber: false });
      await user.click(screen.getByRole('button', { name: messages.rerunCreateButton.defaultMessage }));

      await waitFor(() => expect(mockedUsedNavigate).toHaveBeenCalledWith('/home'));
    });

    it('should include sourceCourseKey in request data for rerun', async () => {
      const user = userEvent.setup();
      const rerunProps = {
        isCreateNewCourse: false,
        initialValues: {
          displayName: 'Test Course',
          org: 'testOrg',
          number: '101',
          run: '',
        },
      };
      renderComponent(rerunProps);
      axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(200, { url: '/home' });

      const runInput = screen.getByPlaceholderText(messages.courseRunPlaceholder.defaultMessage);
      const rerunBtn = screen.getByRole('button', { name: messages.rerunCreateButton.defaultMessage });

      await user.type(runInput, '2024');
      await user.click(rerunBtn);

      await waitFor(() => {
        const postRequest = axiosMock.history.post.find(
          (req) => req.url === getCreateOrRerunCourseUrl(),
        );
        expect(postRequest).toBeDefined();
        const requestData = JSON.parse(postRequest.data);
        expect(requestData.source_course_key).toBe('course-id-mock');
      });
    });

    it('should not include sourceCourseKey in request data for new course', async () => {
      const user = userEvent.setup();
      const createProps = {
        isCreateNewCourse: true,
        initialValues: {
          displayName: 'New Course',
          org: 'testOrg',
          number: '101',
          run: '',
        },
      };
      renderComponent(createProps);
      axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(200, { url: '/course/newCourseId' });

      const runInput = screen.getByPlaceholderText(messages.courseRunPlaceholder.defaultMessage);
      const createBtn = screen.getByRole('button', { name: messages.createButton.defaultMessage });

      await user.type(runInput, '2024');
      await user.click(createBtn);

      await waitFor(() => {
        const postRequest = axiosMock.history.post.find(
          (req) => req.url === getCreateOrRerunCourseUrl(),
        );
        expect(postRequest).toBeDefined();
        const requestData = JSON.parse(postRequest.data);
        expect(requestData.source_course_key).toBeUndefined();
      });
    });

    it('should not navigate when the request fails', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(500);
      renderComponent();

      await fillForm(user);
      await user.click(screen.getByRole('button', { name: messages.createButton.defaultMessage }));

      await waitFor(() => expect(axiosMock.history.post.length).toEqual(1));
      expect(await screen.findByRole('button', { name: messages.createButton.defaultMessage })).toBeEnabled();
      expect(mockedUsedNavigate).not.toHaveBeenCalled();
    });
  });

  it('should be disabled create button if form not filled', async () => {
    renderComponent();
    const createBtn = screen.getByRole('button', { name: messages.createButton.defaultMessage });
    expect(createBtn).toBeDisabled();
  });

  it('should be disabled rerun button if form not filled', async () => {
    renderComponent({ isCreateNewCourse: false });
    const rerunBtn = screen.getByRole('button', { name: messages.rerunCreateButton.defaultMessage });
    expect(rerunBtn).toBeDisabled();
  });

  it('shows error message when total length exceeds 65 characters', async () => {
    renderComponent({
      initialValues: {
        displayName: 'Long Title Course',
        org: 'long-org',
        number: 'number',
        run: '2024',
      },
    });
    const numberInput = screen.getByPlaceholderText(messages.courseNumberPlaceholder.defaultMessage);

    fireEvent.change(numberInput, {
      target: { value: 'long-name-which-is-longer-than-65-characters-to-check-for-errors' },
    });

    await waitFor(() => {
      expect(screen.getByText(
        'The combined length of the organization, course number and course run fields cannot be more than 65 characters.',
      )).toBeInTheDocument();
    });
  });

  it('should be disabled create button if form has error', async () => {
    const user = userEvent.setup();
    renderComponent();
    const createBtn = await screen.findByRole('button', { name: messages.createButton.defaultMessage });
    const displayNameInput = await screen.findByPlaceholderText(messages.courseDisplayNamePlaceholder.defaultMessage);
    const orgInput = await screen.findByText(messages.courseOrgNoOptions.defaultMessage);
    const numberInput = await screen.findByPlaceholderText(messages.courseNumberPlaceholder.defaultMessage);
    const runInput = await screen.findByPlaceholderText(messages.courseRunPlaceholder.defaultMessage);

    fireEvent.change(displayNameInput, { target: { value: 'foo course name' } });
    await user.click(orgInput);
    fireEvent.change(numberInput, { target: { value: 'number with invalid (+) symbol' } });
    fireEvent.change(runInput, { target: { value: 'number with invalid (=) symbol' } });

    expect(createBtn).toBeDisabled();
  });

  it('shows typeahead dropdown with allowed to create org permissions', async () => {
    renderComponent({}, { ...studioHomeMock, allowToCreateNewOrg: true });

    await screen.findByPlaceholderText(messages.courseOrgPlaceholder.defaultMessage);
  });

  it('loads all organizations when the user can create organizations', async () => {
    const user = userEvent.setup();
    axiosMock.onGet(getOrganizationsUrl()).reply(200, ['someOrg', 'otherOrg']);
    renderComponent({}, { ...studioHomeMock, canCreateOrganizations: true });

    await waitFor(() => {
      expect(axiosMock.history.get.some((req) => req.url === getOrganizationsUrl())).toBe(true);
    });
    await user.click(screen.getByText(messages.courseOrgNoOptions.defaultMessage));
    expect(await screen.findByText('someOrg')).toBeInTheDocument();
    expect(screen.queryByText('edx')).not.toBeInTheDocument();
  });

  it('lets the user type an organization while the organizations are still loading', async () => {
    const user = userEvent.setup();
    // Never answer, so the organizations stay loading.
    axiosMock.onGet(getOrganizationsUrl()).reply(() => new Promise(() => {}));
    renderComponent({}, { ...studioHomeMock, allowToCreateNewOrg: true, canCreateOrganizations: true });

    const orgInput = await screen.findByPlaceholderText(messages.courseOrgPlaceholder.defaultMessage);
    await user.type(orgInput, 'newOrg');

    expect(orgInput).toHaveValue('newOrg');
  });

  it('does not load all organizations when the user cannot create organizations', async () => {
    renderComponent();
    await waitFor(() => {
      expect(axiosMock.history.get.some((req) => req.url === getStudioHomeApiUrl())).toBe(true);
    });
    expect(axiosMock.history.get.some((req) => req.url === getOrganizationsUrl())).toBe(false);
  });

  it('shows button pending state', async () => {
    const user = userEvent.setup();
    // Never answer, so the request stays pending.
    axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(() => new Promise(() => {}));
    renderComponent();

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: messages.createButton.defaultMessage }));

    await screen.findByRole('button', { name: messages.creatingButton.defaultMessage });
  });

  it('shows alert error if postErrors presents, until the form changes', async () => {
    const user = userEvent.setup();
    axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(200, { errMsg: 'aaa' });
    renderComponent();

    await fillForm(user);
    await user.click(screen.getByRole('button', { name: messages.createButton.defaultMessage }));

    expect(await screen.findByText('aaa')).toBeInTheDocument();
    expect(mockedUsedNavigate).not.toHaveBeenCalled();

    await user.type(screen.getByPlaceholderText(messages.courseRunPlaceholder.defaultMessage), '2');
    await waitFor(() => expect(screen.queryByText('aaa')).not.toBeInTheDocument());
  });

  it('shows error on field', async () => {
    renderComponent();
    const numberInput = await screen.findByPlaceholderText(messages.courseNumberPlaceholder.defaultMessage);

    fireEvent.change(numberInput, { target: { value: 'number with invalid (+) symbol' } });
    fireEvent.blur(numberInput);

    await waitFor(() => {
      expect(screen.getByText(messages.disallowedCharsError.defaultMessage)).toBeInTheDocument();
    });
  });
});
