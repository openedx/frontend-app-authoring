import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { getCourseAppsApiUrl } from '@src/data/api';
import appSettingsMessages from '@src/pages-and-resources/app-settings-modal/messages';
import PagesAndResourcesProvider from '@src/pages-and-resources/PagesAndResourcesProvider';
import {
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';

import NotesSettings from './Settings';
import messages from './messages';

const courseId = 'course-v1:edX+TestX+Test_Course';
const courseAppsUrl = `${getCourseAppsApiUrl()}/${courseId}`;

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
const onClose = jest.fn();
// jsdom has no scrollIntoView, and the modal scrolls to the error alert when saving fails.
window.HTMLElement.prototype.scrollIntoView = jest.fn();

const renderSettings = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <PagesAndResourcesProvider courseId={courseId}>
        <NotesSettings onClose={onClose} />
      </PagesAndResourcesProvider>
    </CourseAuthoringProvider>,
  );

const appSwitch = () => screen.findByRole('checkbox', { name: /^Notes/ });

describe('the notes settings', () => {
  beforeEach(() => {
    onClose.mockClear();
    ({ axiosMock } = initializeMocks());
    axiosMock.onGet(courseAppsUrl).reply(200, [{ id: 'edxnotes', name: 'Notes', enabled: true }]);
  });

  it('open with the current values', async () => {
    renderSettings();

    expect(await screen.findByRole('dialog', { name: messages.heading.defaultMessage })).toBeInTheDocument();
    expect(await appSwitch()).toBeChecked();
  });

  it('save the app turned off, and close', async () => {
    axiosMock.onPatch(courseAppsUrl).reply(200);
    renderSettings();
    const user = userEvent.setup();

    await user.click(await appSwitch());
    await user.click(screen.getByRole('button', { name: appSettingsMessages.save.defaultMessage }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(axiosMock.history.patch).toHaveLength(1);
    expect(axiosMock.history.patch[0].url).toBe(courseAppsUrl);
    expect(JSON.parse(axiosMock.history.patch[0].data)).toEqual({ id: 'edxnotes', enabled: false });
  });

  it('show an error, and stay open, when saving fails', async () => {
    axiosMock.onPatch(courseAppsUrl).reply(500);
    renderSettings();
    const user = userEvent.setup();

    await user.click(await appSwitch());
    await user.click(screen.getByRole('button', { name: appSettingsMessages.save.defaultMessage }));

    expect(await screen.findByText(appSettingsMessages.errorSavingTitle.defaultMessage)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('close on Cancel, saving nothing', async () => {
    renderSettings();
    const user = userEvent.setup();
    await appSwitch();

    await user.click(screen.getByRole('button', { name: appSettingsMessages.cancel.defaultMessage }));

    expect(onClose).toHaveBeenCalled();
    expect(axiosMock.history.patch).toHaveLength(0);
  });
});
