import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';
import app from '@src/app';
import helpSidebarMessages from '@src/generic/help-sidebar/messages';
import {
  initializeMocks,
  render,
  screen,
} from '@src/testUtils';
import messages from './messages';
import GradingSidebar from '.';

describe('<GradingSidebar />', () => {
  beforeEach(async () => {
    initializeMocks();
  });

  it('renders sidebar text content correctly', async () => {
    render(<GradingSidebar courseId="123" />);
    expect(await screen.findByText(messages.gradingSidebarTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.gradingSidebarAbout1.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.gradingSidebarAbout2.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.gradingSidebarAbout3.defaultMessage)).toBeInTheDocument();
  });

  it('links to the proctored exam settings and the other settings pages through the router', async () => {
    const courseId = 'course-v1:org+101+101';
    const proctoredExamSettingsUrl = `/course/${courseId}/pages-and-resources/proctoring/settings`;
    // Authoring's routes at `/authoring`, in a site served under `/site`.
    setSiteConfig({ ...getSiteConfig(), apps: [app] });
    render(<GradingSidebar courseId={courseId} proctoredExamSettingsUrl={proctoredExamSettingsUrl} />, {
      path: '/authoring/course/:courseId/settings/grading',
      routerProps: { basename: '/site', initialEntries: [`/site/authoring/course/${courseId}/settings/grading`] },
    });

    const proctoringLink = await screen.findByRole('link', {
      name: helpSidebarMessages.sidebarLinkToProctoredExamSettings.defaultMessage,
    });
    expect(proctoringLink).toHaveAttribute('href', `/site/authoring${proctoredExamSettingsUrl}`);
    expect(screen.getByRole('link', { name: helpSidebarMessages.sidebarLinkToGroupConfigurations.defaultMessage }))
      .toHaveAttribute('href', `/site/authoring/course/${courseId}/group_configurations`);
    expect(screen.getByRole('link', { name: helpSidebarMessages.sidebarLinkToAdvancedSettings.defaultMessage }))
      .toHaveAttribute('href', `/site/authoring/course/${courseId}/settings/advanced`);
    // The page does not link to itself.
    expect(screen.queryByRole('link', { name: helpSidebarMessages.sidebarLinkToGrading.defaultMessage }))
      .not.toBeInTheDocument();
  });
});
