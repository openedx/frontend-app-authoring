import { getSiteConfig } from '@openedx/frontend-base';

import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl } from '../data/api';
import messages from '../messages';
import { trimSlashes } from './utils';
import { CardItem } from '.';

let axiosMock;

/** Wait until the Studio Home data (which decides whether reruns are allowed) is loaded */
const waitForStudioHomeData = () =>
  waitFor(() => {
    expect(axiosMock.history.get.some((req) => req.url === getStudioHomeApiUrl())).toBe(true);
  });

describe('<CardItem />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
  });

  it('should render course details for non-library course', () => {
    const props = studioHomeMock.archivedCourses[0];
    render(<CardItem {...props} />);
    expect(screen.getByText(`${props.org} / ${props.number} / ${props.run}`)).toBeInTheDocument();
  });

  it('should render correct links for non-library course', async () => {
    const props = studioHomeMock.archivedCourses[0];
    render(<CardItem {...props} />);
    const courseTitleLink = screen.getByText(props.displayName);
    expect(courseTitleLink).toHaveAttribute('href', `${props.url}`);
    const dropDownMenu = screen.getByRole('button', { name: /course actions/i });
    fireEvent.click(dropDownMenu);
    const btnReRunCourse = await screen.findByText(messages.btnReRunText.defaultMessage);
    expect(btnReRunCourse).toHaveAttribute('href', props.rerunLink);
    const viewLiveLink = screen.getByText(messages.viewLiveBtnText.defaultMessage);
    expect(viewLiveLink).toHaveAttribute('href', props.lmsLink);
  });

  it('should render correct links for non-library course pagination', async () => {
    const props = studioHomeMock.archivedCourses[0];
    render(<CardItem {...props} />);
    const courseTitleLink = screen.getByText(props.displayName);
    expect(courseTitleLink).toHaveAttribute('href', `${props.url}`);
    const dropDownMenu = screen.getByRole('button', { name: /course actions/i });
    fireEvent.click(dropDownMenu);
    const btnReRunCourse = await screen.findByText(messages.btnReRunText.defaultMessage);
    expect(btnReRunCourse).toHaveAttribute('href', `/${trimSlashes(props.rerunLink)}`);
    const viewLiveLink = screen.getByText(messages.viewLiveBtnText.defaultMessage);
    expect(viewLiveLink).toHaveAttribute('href', props.lmsLink);
  });

  it('should render course details for library course', () => {
    const props = { ...studioHomeMock.archivedCourses[0], isLibraries: true };
    render(<CardItem {...props} />);
    const courseTitleLink = screen.getByText(props.displayName);
    expect(courseTitleLink).toHaveAttribute('href', `${getSiteConfig().cmsBaseUrl}${props.url}`);
    expect(screen.getByText(`${props.org} / ${props.number}`)).toBeInTheDocument();
  });

  it('should hide rerun button if disallowed', async () => {
    const props = studioHomeMock.archivedCourses[0];
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, { ...studioHomeMock, allowCourseReruns: false });
    render(<CardItem {...props} />);
    await waitForStudioHomeData();
    fireEvent.click(screen.getByRole('button', { name: /course actions/i }));
    expect(await screen.findByText(messages.viewLiveBtnText.defaultMessage)).toBeInTheDocument();
    expect(screen.queryByText(messages.btnReRunText.defaultMessage)).not.toBeInTheDocument();
  });

  it('should be read only course if old mongo course', async () => {
    const props = studioHomeMock.courses[1];
    render(<CardItem {...props} />);
    await waitForStudioHomeData();
    expect(screen.queryByText(props.displayName)).not.toHaveAttribute('href');
    expect(screen.queryByText(messages.btnReRunText.defaultMessage)).not.toBeInTheDocument();
    expect(screen.queryByText(messages.viewLiveBtnText.defaultMessage)).not.toBeInTheDocument();
  });

  it('should render export button for library card when exportUrl is provided', async () => {
    const props = { ...studioHomeMock.archivedCourses[0], isLibraries: true };
    const exportUrl = 'http://localhost:18010/export/library-v1:LSE+123';
    render(<CardItem {...props} exportUrl={exportUrl} />);
    const exportBtn = screen.getByRole('link', { name: messages.exportLibraryBtnText.defaultMessage });
    expect(exportBtn).toHaveAttribute('href', exportUrl);
  });

  it('should not render export button when exportUrl is not provided', () => {
    const props = { ...studioHomeMock.archivedCourses[0], isLibraries: true };
    render(<CardItem {...props} />);
    expect(screen.queryByRole('link', { name: messages.exportLibraryBtnText.defaultMessage })).not.toBeInTheDocument();
  });

  it('should render course key if displayname is empty', () => {
    const props = studioHomeMock.courses[1];
    const courseKeyTest = 'course-key';
    render(
      <CardItem
        {...props}
        displayName=""
        courseKey={courseKeyTest}
        lmsLink="lmsLink"
        rerunLink="returnLink"
        url="url"
      />,
    );
    expect(screen.getByText(courseKeyTest)).toBeInTheDocument();
  });
});
