import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';

import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { COURSE_CREATOR_STATES } from '../../constants';
import { getRequestCourseCreatorUrl, getStudioHomeApiUrl } from '../data/api';
import messages from './messages';
import CollapsibleStateWithAction from '.';

let axiosMock;

const {
  studioName,
  studioShortName,
} = studioHomeMock;

const props = {
  state: COURSE_CREATOR_STATES.unrequested,
};

describe('<CollapsibleStateWithAction />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
  });

  it('renders collapsible unrequested state successfully closed', async () => {
    render(<CollapsibleStateWithAction {...props} />);
    expect(await screen.findByText(`Becoming a course creator in ${studioShortName}`)).toBeInTheDocument();
    expect(screen.queryByText(`${studioName} is a hosted solution for our xConsortium partners and selected guests.`))
      .not.toBeInTheDocument();
  });

  it('renders collapsible pending state successfully closed', () => {
    render(<CollapsibleStateWithAction {...props} state={COURSE_CREATOR_STATES.pending} />);
    expect(screen.getByText(messages.pendingCollapsibleTitle.defaultMessage)).toBeInTheDocument();
  });

  it('renders collapsible denied state successfully closed', () => {
    render(<CollapsibleStateWithAction {...props} state={COURSE_CREATOR_STATES.denied} />);
    expect(screen.getByText(messages.deniedCollapsibleTitle.defaultMessage)).toBeInTheDocument();
  });

  it('renders collapsible denied state successfully opened', async () => {
    render(<CollapsibleStateWithAction {...props} state={COURSE_CREATOR_STATES.denied} />);
    const container = screen.getByText(messages.deniedCollapsibleTitle.defaultMessage);

    fireEvent.click(container);
    await waitFor(() => {
      expect(screen.getByText(messages.deniedCollapsibleState.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(messages.deniedCollapsibleActionTitle.defaultMessage)).toBeInTheDocument();
    });
  });

  it('requests course creator rights, then reloads the Studio Home data', async () => {
    axiosMock.onPost(getRequestCourseCreatorUrl()).reply(200, {});
    render(<CollapsibleStateWithAction {...props} />);
    fireEvent.click(await screen.findByText(`Becoming a course creator in ${studioShortName}`));

    const getCountBefore = () => axiosMock.history.get.filter((req) => req.url === getStudioHomeApiUrl()).length;
    const homeRequestsBefore = getCountBefore();
    fireEvent.click(screen.getByRole('button', { name: messages.unrequestedCollapsibleDefaultButton.defaultMessage }));

    await waitFor(() => expect(axiosMock.history.post.length).toEqual(1));
    await waitFor(() => expect(getCountBefore()).toBeGreaterThan(homeRequestsBefore));
    expect(
      await screen.findByRole('button', { name: messages.unrequestedCollapsibleDefaultButton.defaultMessage }),
    ).toBeInTheDocument();
  });

  it('shows the pending state while requesting course creator rights', async () => {
    axiosMock.onPost(getRequestCourseCreatorUrl()).reply(() => new Promise(() => {}));
    render(<CollapsibleStateWithAction {...props} />);
    fireEvent.click(await screen.findByText(`Becoming a course creator in ${studioShortName}`));

    fireEvent.click(screen.getByRole('button', { name: messages.unrequestedCollapsibleDefaultButton.defaultMessage }));

    expect(
      await screen.findByRole('button', { name: messages.unrequestedCollapsiblePendingButton.defaultMessage }),
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows the error state when requesting course creator rights fails', async () => {
    axiosMock.onPost(getRequestCourseCreatorUrl()).reply(500);
    render(<CollapsibleStateWithAction {...props} />);
    fireEvent.click(await screen.findByText(`Becoming a course creator in ${studioShortName}`));

    fireEvent.click(screen.getByRole('button', { name: messages.unrequestedCollapsibleDefaultButton.defaultMessage }));

    expect(
      await screen.findByRole('button', { name: messages.unrequestedCollapsibleFailedButton.defaultMessage }),
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
