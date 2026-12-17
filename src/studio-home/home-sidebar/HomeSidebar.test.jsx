import { initializeMocks, render, screen } from '@src/testUtils';
import { COURSE_CREATOR_STATES } from '@src/constants';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl } from '../data/api';
import HomeSidebar from '.';

const {
  studioName,
  studioShortName,
} = studioHomeMock;

let axiosMock;

describe('<HomeSidebar />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
  });

  it('renders about and other sidebar titles correctly', async () => {
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);

    render(<HomeSidebar />);
    expect(await screen.findByText(`New to ${studioName}?`)).toBeInTheDocument();
    expect(
      screen.getByText(
        `Click "Looking for help with Studio" at the bottom of the page to access our continually updated documentation and other ${studioShortName} resources.`,
      ),
    ).toBeInTheDocument();
  });

  it('shows mail to get instruction', async () => {
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, {
      ...studioHomeMock,
      courseCreatorStatus: COURSE_CREATOR_STATES.disallowedForThisSite,
      studioRequestEmail: 'mock@example.com',
    });

    render(<HomeSidebar />);
    expect(await screen.findByText(`Can I create courses in ${studioName}?`)).toBeInTheDocument();
    expect(screen.getByText(`In order to create courses in ${studioName}, you must`)).toBeInTheDocument();
  });

  it('shows unrequested instructions', async () => {
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, {
      ...studioHomeMock,
      courseCreatorStatus: COURSE_CREATOR_STATES.unrequested,
    });

    render(<HomeSidebar />);
    expect(await screen.findByText(`Can I create courses in ${studioName}?`)).toBeInTheDocument();
    expect(
      screen.getByText(
        `In order to create courses in ${studioName}, you must have course creator privileges to create your own course.`,
      ),
    ).toBeInTheDocument();
  });

  it('shows denied instructions', async () => {
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, {
      ...studioHomeMock,
      courseCreatorStatus: COURSE_CREATOR_STATES.denied,
    });

    render(<HomeSidebar />);
    expect(await screen.findByText(`Can I create courses in ${studioName}?`)).toBeInTheDocument();
    expect(screen.getByText(`Your request to author courses in ${studioName} has been denied.`, { exact: false }))
      .toBeInTheDocument();
  });
});
