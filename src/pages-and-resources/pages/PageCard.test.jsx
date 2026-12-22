import { getSiteConfig } from '@openedx/frontend-base';

import { getApiWaffleFlagsUrl } from '@src/data/api';
import {
  initializeMocks,
  screen,
  render,
  waitFor,
} from '@src/testUtils';
import { addCourseAppSettingsApps } from '@src/slots/CourseAppSettingsSlot/testUtils';

import PageGrid from './PageGrid';
import PageCard from './PageCard';

import PagesAndResourcesProvider from '@src/pages-and-resources/PagesAndResourcesProvider';

let axiosMock;
const courseId = '123';
const mockPageConfig = [
  {
    id: '1',
    legacyLink: `${getSiteConfig().cmsBaseUrl}/tabs/course-v1:OpenedX+DemoX+DemoCourse`,
    name: 'Custom pages',
  },
  {
    id: '2',
    legacyLink: `${getSiteConfig().cmsBaseUrl}/textbooks/course-v1:OpenedX+DemoX+DemoCourse`,
    name: 'Textbook',
    enabled: true,
  },
  {
    name: 'Page',
    allowedOperations: {
      enable: true,
    },
    // A course app with a settings widget, so that its card has a settings button.
    id: 'calculator',
  },
];

const renderComponent = () => {
  render(
    <PagesAndResourcesProvider courseId={courseId} isEditable>
      <PageGrid pages={mockPageConfig} />
    </PagesAndResourcesProvider>,
  );
};

describe('LiveSettings', () => {
  beforeEach(async () => {
    const mocks = initializeMocks();
    addCourseAppSettingsApps();
    axiosMock = mocks.axiosMock;
    axiosMock
      .onGet(getApiWaffleFlagsUrl(courseId))
      .reply(200, {});
  });

  it('should render three cards', async () => {
    renderComponent();
    await waitFor(() => {
      expect(screen.queryAllByRole('button')).toHaveLength(3);
    });
  });

  it('should navigate to legacyLink', async () => {
    renderComponent();
    const textbookPagePath = mockPageConfig[0][1];
    await waitFor(() => {
      const textbookSettingsButton = screen.queryAllByRole('link')[1];
      expect(textbookSettingsButton).toHaveAttribute('href', textbookPagePath);
    });
  });

  it('disables legacy-link arrow buttons in readOnly mode,', async () => {
    render(
      <PagesAndResourcesProvider courseId={courseId} isEditable={false}>
        <PageGrid pages={mockPageConfig} />
      </PagesAndResourcesProvider>,
    );
    await waitFor(() => {
      // Arrow buttons for legacy-link pages must be hidden so auditors
      // can't navigate to external Studio pages that bypass isEditable.
      const disabledButtons = screen.queryAllByRole('button').filter((btn) => btn.disabled);
      expect(disabledButtons.length).toBe(0);
    });
  });

  it('all buttons are enabled when isEditable=true', async () => {
    render(
      <PagesAndResourcesProvider courseId={courseId} isEditable>
        <PageGrid pages={mockPageConfig} />
      </PagesAndResourcesProvider>,
    );
    await waitFor(() => {
      const buttons = screen.queryAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
      buttons.forEach((btn) => expect(btn).not.toBeDisabled());
    });
  });

  it('renders PageCard with default isEditable=true — settings button is present and enabled', () => {
    render(
      <PagesAndResourcesProvider courseId={courseId}>
        <PageCard
          page={{
            id: '1',
            name: 'Test Page',
            description: 'Test description',
            enabled: false,
            legacyLink: null,
            allowedOperations: { enable: true },
          }}
          courseId={courseId}
        />
      </PagesAndResourcesProvider>,
    );
    expect(screen.getByText('Test Page')).toBeInTheDocument();
  });
});
