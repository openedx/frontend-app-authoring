import { useLocation } from 'react-router-dom';

import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import { getOrganizationsUrl } from '../../generic/data/api';
import { genericQueryKeys } from '@src/generic/data/apiHooks';
import messages from '../messages';
import OrganizationSection from '.';

const LocationDisplay = () => {
  const location = useLocation();
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>;
};

const renderComponent = (url = '/') =>
  render(
    <>
      <OrganizationSection />
      <LocationDisplay />
    </>,
    { routerProps: { initialEntries: [url] } },
  );

let axiosMock;
let queryClient;

describe('<OrganizationSection />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    queryClient = mocks.queryClient;
    axiosMock.onGet(getOrganizationsUrl()).reply(200, ['edX', 'org']);
  });

  it('renders text content correctly', () => {
    renderComponent();
    expect(screen.getByText(messages.organizationTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.organizationLabel.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.organizationSubmitBtnText.defaultMessage)).toBeInTheDocument();
  });

  it('shows the organization of the URL', async () => {
    renderComponent('/home?org=edX');

    await waitFor(() => {
      expect(screen.getByPlaceholderText(messages.organizationInputPlaceholder.defaultMessage)).toHaveValue('edX');
    });
  });

  it('shows an organization that is not in the list as it is typed', async () => {
    const user = userEvent.setup();
    renderComponent();
    await waitFor(() => expect(queryClient.getQueryData(genericQueryKeys.organizations())).toBeDefined());

    const orgInput = screen.getByPlaceholderText(messages.organizationInputPlaceholder.defaultMessage);
    await user.type(orgInput, 'Foo');

    expect(orgInput).toHaveValue('Foo');
  });

  it('should change path after selecting org', async () => {
    const selectedOrgStr = 'edX';
    renderComponent();

    const orgInput = screen.getByPlaceholderText(messages.organizationInputPlaceholder.defaultMessage);
    // The options show up once the organizations are loaded
    await waitFor(() => {
      fireEvent.click(orgInput);
      expect(screen.getByText(selectedOrgStr)).toBeInTheDocument();
    });
    expect(axiosMock.history.get[0].url).toEqual(getOrganizationsUrl());

    fireEvent.click(screen.getByText(selectedOrgStr));

    const submitButton = screen.getByRole('button', { name: messages.organizationSubmitBtnText.defaultMessage });
    fireEvent.click(submitButton);

    expect(screen.getByTestId('location-display')).toHaveTextContent(`/home?org=${selectedOrgStr}`);
    expect(screen.getByDisplayValue(selectedOrgStr)).toBeInTheDocument();
  });

  it('should keep the course list filters of the URL, but not its page', async () => {
    renderComponent('/home?archived_only=true&page=3');

    const orgInput = screen.getByPlaceholderText(messages.organizationInputPlaceholder.defaultMessage);
    await waitFor(() => {
      fireEvent.click(orgInput);
      expect(screen.getByText('edX')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('edX'));
    fireEvent.click(screen.getByRole('button', { name: messages.organizationSubmitBtnText.defaultMessage }));

    expect(screen.getByTestId('location-display')).toHaveTextContent('/home?archived_only=true&org=edX');
  });
});
