import { getSiteConfig } from '@openedx/frontend-base';
import { initializeMocks, render } from '@src/testUtils';

import { contentGroupsMock } from '../__mocks__';
import UsageList from './UsageList';
import messages from './messages';

const courseId = 'course-v1:org+101+101';
const usages = contentGroupsMock.groups[1]?.usage;

const renderComponent = (props = {}) => render(<UsageList courseId={courseId} itemList={usages} {...props} />);

describe('<UsageList />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders component correctly, linking each usage to its unit page in this app', () => {
    const { getByText, getAllByRole } = renderComponent();
    expect(getByText(messages.accessTo.defaultMessage)).toBeInTheDocument();
    expect(getAllByRole('link')).toHaveLength(2);
    getAllByRole('link').forEach((el, idx) => {
      const usageKey = usages[idx].url.replace('/container/', '');
      expect(el).toHaveAttribute('href', `/course/${courseId}/container/${usageKey}`);
      expect(getByText(usages[idx].label)).toBeVisible();
    });
  });

  it('links a usage that is not a legacy unit path against the CMS, as given', () => {
    const { getByRole } = renderComponent({ itemList: [{ label: 'Elsewhere', url: '/some/other/page' }] });
    expect(getByRole('link', { name: 'Elsewhere' }))
      .toHaveAttribute('href', `${getSiteConfig().cmsBaseUrl}/some/other/page`);
  });

  it('renders experiment component correctly', () => {
    const { getByText } = renderComponent({ isExperiment: true });
    expect(
      getByText(messages.experimentAccessTo.defaultMessage),
    ).toBeInTheDocument();
  });
});
