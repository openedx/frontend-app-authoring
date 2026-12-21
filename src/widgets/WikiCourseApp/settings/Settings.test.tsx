import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { getCourseAdvancedSettingsApiUrl, getCourseAppsApiUrl } from '@src/data/api';
import appSettingsMessages from '@src/pages-and-resources/app-settings-modal/messages';
import PagesAndResourcesProvider from '@src/pages-and-resources/PagesAndResourcesProvider';
import {
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';

import WikiSettings from './Settings';
import messages from './messages';

const courseId = 'course-v1:edX+TestX+Test_Course';
const courseAppsUrl = `${getCourseAppsApiUrl()}/${courseId}`;
const advancedSettingsUrl = getCourseAdvancedSettingsApiUrl(courseId);

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
const onClose = jest.fn();
// jsdom has no scrollIntoView, and the modal scrolls to the error alert when saving fails.
window.HTMLElement.prototype.scrollIntoView = jest.fn();

const renderSettings = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <PagesAndResourcesProvider courseId={courseId}>
        <WikiSettings onClose={onClose} />
      </PagesAndResourcesProvider>
    </CourseAuthoringProvider>,
  );

const publicAccessSwitch = () => screen.findByRole('checkbox', { name: messages.enablePublicWikiLabel.defaultMessage });

describe('the wiki settings', () => {
  beforeEach(() => {
    onClose.mockClear();
    ({ axiosMock } = initializeMocks());
    axiosMock.onGet(courseAppsUrl).reply(200, [{ id: 'wiki', name: 'Wiki', enabled: true }]);
    axiosMock.onGet(advancedSettingsUrl).reply(200, { allow_public_wiki_access: { value: true } });
  });

  it('open with the current values', async () => {
    renderSettings();

    expect(await screen.findByRole('dialog', { name: messages.heading.defaultMessage })).toBeInTheDocument();
    expect(await publicAccessSwitch()).toBeChecked();
    // The course app's own switch, with its "Enabled" badge.
    expect(screen.getByRole('checkbox', { name: /^Wiki/ })).toBeChecked();
  });

  it('save a change to public access, and close', async () => {
    axiosMock.onPatch(advancedSettingsUrl).reply(200, { allow_public_wiki_access: { value: false } });
    renderSettings();
    const user = userEvent.setup();

    await user.click(await publicAccessSwitch());
    await user.click(screen.getByRole('button', { name: appSettingsMessages.save.defaultMessage }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(axiosMock.history.patch).toHaveLength(1);
    expect(axiosMock.history.patch[0].url).toBe(advancedSettingsUrl);
    expect(JSON.parse(axiosMock.history.patch[0].data)).toEqual({ allow_public_wiki_access: { value: false } });
  });

  it('show an error, and stay open, when saving fails', async () => {
    axiosMock.onPatch(advancedSettingsUrl).reply(500);
    renderSettings();
    const user = userEvent.setup();

    await user.click(await publicAccessSwitch());
    await user.click(screen.getByRole('button', { name: appSettingsMessages.save.defaultMessage }));

    expect(await screen.findByText(appSettingsMessages.errorSavingTitle.defaultMessage)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('close on Cancel, saving nothing', async () => {
    renderSettings();
    const user = userEvent.setup();
    await publicAccessSwitch();

    await user.click(screen.getByRole('button', { name: appSettingsMessages.cancel.defaultMessage }));

    expect(onClose).toHaveBeenCalled();
    expect(axiosMock.history.patch).toHaveLength(0);
  });
});
