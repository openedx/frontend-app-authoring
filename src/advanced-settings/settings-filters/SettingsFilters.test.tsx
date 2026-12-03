import userEvent from '@testing-library/user-event';
import { render, initializeMocks } from '@src/testUtils';
import SettingsFilters from './SettingsFilters';
import messages from './messages';

const renderFilters = (props = {}) =>
  render(
    <SettingsFilters
      filterText=""
      onFilterChange={jest.fn()}
      showDeprecated={false}
      onDeprecatedChange={jest.fn()}
      expandAll
      onExpandAllChange={jest.fn()}
      {...props}
    />,
  );

describe('<SettingsFilters />', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    initializeMocks();
    user = userEvent.setup();
  });

  it('renders the search field', () => {
    const { getByRole } = renderFilters({});
    expect(getByRole('searchbox')).toBeInTheDocument();
  });

  it('calls onFilterChange when the search value changes', async () => {
    const user = userEvent.setup();
    const onFilterChange = jest.fn();
    const { getByRole } = renderFilters({ onFilterChange });
    await user.click(getByRole('searchbox'));
    await user.paste('proctoring');
    expect(onFilterChange).toHaveBeenCalledWith('proctoring');
  });

  it('shows "Collapse all" when expandAll is true', () => {
    const { getByText } = renderFilters({ expandAll: true });
    expect(getByText(messages.collapseAll.defaultMessage)).toBeInTheDocument();
  });

  it('shows "Expand all" when expandAll is false', () => {
    const { getByText } = renderFilters({ expandAll: false });
    expect(getByText(messages.expandAll.defaultMessage)).toBeInTheDocument();
  });

  it('calls onExpandAllChange with false when "Collapse all" is clicked', async () => {
    const onExpandAllChange = jest.fn();
    const { getByText } = renderFilters({ expandAll: true, onExpandAllChange });
    await user.click(getByText(messages.collapseAll.defaultMessage));
    expect(onExpandAllChange).toHaveBeenCalledWith(false);
  });

  it('calls onExpandAllChange with true when "Expand all" is clicked', async () => {
    const onExpandAllChange = jest.fn();
    const { getByText } = renderFilters({ expandAll: false, onExpandAllChange });
    await user.click(getByText(messages.expandAll.defaultMessage));
    expect(onExpandAllChange).toHaveBeenCalledWith(true);
  });

  it('shows "Show deprecated" when showDeprecated is false', () => {
    const { getByText } = renderFilters({ showDeprecated: false });
    expect(getByText(messages.showDeprecated.defaultMessage)).toBeInTheDocument();
  });

  it('shows "Hide deprecated" when showDeprecated is true', () => {
    const { getByText } = renderFilters({ showDeprecated: true });
    expect(getByText(messages.hideDeprecated.defaultMessage)).toBeInTheDocument();
  });

  it('calls onDeprecatedChange with true when "Show deprecated" is clicked', async () => {
    const onDeprecatedChange = jest.fn();
    const { getByText } = renderFilters({ showDeprecated: false, onDeprecatedChange });
    await user.click(getByText(messages.showDeprecated.defaultMessage));
    expect(onDeprecatedChange).toHaveBeenCalledWith(true);
  });

  it('calls onDeprecatedChange with false when "Hide deprecated" is clicked', async () => {
    const onDeprecatedChange = jest.fn();
    const { getByText } = renderFilters({ showDeprecated: true, onDeprecatedChange });
    await user.click(getByText(messages.hideDeprecated.defaultMessage));
    expect(onDeprecatedChange).toHaveBeenCalledWith(false);
  });

  it('calls onFilterChange with empty string when the search is cleared', async () => {
    const user = userEvent.setup();
    const onFilterChange = jest.fn();
    const { getByRole } = renderFilters({ onFilterChange, filterText: 'proctoring' });
    await user.click(getByRole('button', { name: messages.searchClearButton.defaultMessage }));
    expect(onFilterChange).toHaveBeenCalledWith('');
  });
});
