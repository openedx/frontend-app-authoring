import type MockAdapter from 'axios-mock-adapter';

import { initializeMocks, render, screen } from '@src/testUtils';

import SearchModal from './SearchModal';
import { getContentSearchConfigUrl } from '../search-manager/data/api';

let axiosMock: MockAdapter;

const renderSearchModal = () => render(<SearchModal courseId="" isOpen onClose={() => undefined} />);

describe('<SearchModal />', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('should render the search ui if the config is loaded', async () => {
    axiosMock.onGet(getContentSearchConfigUrl()).replyOnce(200, {
      url: 'https://meilisearch.example.com',
      index: 'test-index',
      apiKey: 'test-api-key',
    });
    const { findByText } = renderSearchModal();
    expect(await findByText('Start searching to find content')).toBeInTheDocument();
  });

  it('should render the error message if the api call throws', async () => {
    axiosMock.onGet(getContentSearchConfigUrl()).networkError();
    const { findByText } = renderSearchModal();
    expect(await findByText('An error occurred. Unable to load search results.')).toBeInTheDocument();
  });

  it('should set focus on the search input box when loaded in the modal', async () => {
    axiosMock.onGet(getContentSearchConfigUrl()).replyOnce(200, {
      url: 'https://meilisearch.example.com',
      index: 'test-index',
      apiKey: 'test-api-key',
    });
    renderSearchModal();
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });
});
