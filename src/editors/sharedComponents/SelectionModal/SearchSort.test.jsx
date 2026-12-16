import '@testing-library/jest-dom';
import {
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { IntlProvider } from '@openedx/frontend-base';

import {
  filterKeys,
  filterMessages,
  sortKeys,
  sortMessages,
} from '../../containers/VideoGallery/utils';
import {
  sortKeys as imageSortKeys,
  sortMessages as imageSortMessages,
} from '../ImageUploadModal/SelectImageModal/utils';
import SearchSort from './SearchSort';
import messages from './messages';

// FB-TODO(editors): jest.unmock of a platform module: check what it undoes now that everything comes from @openedx/frontend-base
jest.unmock('@edx/frontend-platform/i18n');
jest.unmock('@openedx/paragon');
jest.unmock('@openedx/paragon/icons');

describe('SearchSort component', () => {
  const props = {
    searchString: '',
    onSearchChange: jest.fn()
      .mockName('props.onSearchChange'),
    clearSearchString: jest.fn()
      .mockName('props.clearSearchString'),
    sortBy: sortKeys.dateOldest,
    sortKeys,
    sortMessages,
    onSortClick: jest.fn()
      .mockName('props.onSortClick'),
    switchMessage: {
      id: 'test.id',
      defaultMessage: 'test message',
    },
    filterBy: filterKeys.anyStatus,
    onFilterClick: jest.fn(),
    filterKeys,
    filterMessages,
    showSwitch: true,
  };

  function getComponent(overrideProps = {}) {
    return render(
      <IntlProvider locale="en">
        <SearchSort {...props} {...overrideProps} />
      </IntlProvider>,
    );
  }

  test('adds a sort option for each sortKey', () => {
    const { getByRole } = getComponent();
    fireEvent.click(screen.getByRole('button', {
      name: /By oldest/i,
    }));
    Object.values(sortMessages)
      .forEach(({ defaultMessage }) => {
        expect(getByRole('link', { name: `By ${defaultMessage}` }))
          .toBeInTheDocument();
      });
  });
  test('adds a sort option for each sortKey', () => {
    const { getByRole } = getComponent();
    fireEvent.click(screen.getByRole('button', { name: /oldest/i }));
    Object.values(sortMessages)
      .forEach(({ defaultMessage }) => {
        expect(getByRole('link', { name: `By ${defaultMessage}` }))
          .toBeInTheDocument();
      });
  });
  test('separates "By" from the sort option', () => {
    getComponent();
    expect(screen.getByRole('button', { name: /By oldest/i }))
      .toHaveTextContent('By oldest');
  });
  test('renders "By" once for labels that already read as a phrase', () => {
    getComponent({ sortKeys: imageSortKeys, sortMessages: imageSortMessages });
    expect(screen.getByRole('button', { name: 'By date added (oldest)' }))
      .toBeInTheDocument();
  });
  test('adds a filter option for each filter key', () => {
    const { getByTestId } = getComponent();
    fireEvent.click(getByTestId('dropdown-filter'));
    Object.keys(filterMessages)
      .forEach((key) => {
        expect(getByTestId(`dropdown-filter-${key}`))
          .toBeInTheDocument();
      });
  });
  test('searchbox should show clear message button when not empty', () => {
    const { queryByRole } = getComponent({ searchString: 'some string' });
    expect(queryByRole('button', { name: messages.clearSearch.defaultMessage }))
      .toBeInTheDocument();
  });
});
