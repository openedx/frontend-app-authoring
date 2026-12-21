import { mergeAppConfig } from '@openedx/frontend-base';

import { appId } from '@src/constants';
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

import ProgressSettings from './Settings';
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
        <ProgressSettings onClose={onClose} />
      </PagesAndResourcesProvider>
    </CourseAuthoringProvider>,
  );

const appSwitch = () => screen.findByRole('checkbox', { name: /^Progress/ });
const graphSwitch = () => screen.findByRole('checkbox', { name: messages.enableGraphLabel.defaultMessage });
const save = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: appSettingsMessages.save.defaultMessage }));

describe('the progress settings', () => {
  beforeEach(() => {
    onClose.mockClear();
    ({ axiosMock } = initializeMocks());
    axiosMock.onGet(courseAppsUrl).reply(200, [{ id: 'progress', name: 'Progress', enabled: true }]);
    axiosMock.onGet(advancedSettingsUrl).reply(200, { disable_progress_graph: { value: false } });
  });

  describe('with the progress graph setting', () => {
    beforeEach(() => {
      mergeAppConfig(appId, { ENABLE_PROGRESS_GRAPH_SETTINGS: true });
    });

    it('open with the current values', async () => {
      renderSettings();

      expect(await screen.findByRole('dialog', { name: messages.heading.defaultMessage })).toBeInTheDocument();
      expect(await graphSwitch()).toBeChecked();
      expect(await appSwitch()).toBeChecked();
    });

    it('save the graph turned off, and close', async () => {
      axiosMock.onPatch(advancedSettingsUrl).reply(200, { disable_progress_graph: { value: true } });
      renderSettings();
      const user = userEvent.setup();

      await user.click(await graphSwitch());
      await save(user);

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(axiosMock.history.patch).toHaveLength(1);
      expect(axiosMock.history.patch[0].url).toBe(advancedSettingsUrl);
      expect(JSON.parse(axiosMock.history.patch[0].data)).toEqual({ disable_progress_graph: { value: true } });
    });

    it('show an error, and stay open, when saving fails', async () => {
      axiosMock.onPatch(advancedSettingsUrl).reply(500);
      renderSettings();
      const user = userEvent.setup();

      await user.click(await graphSwitch());
      await save(user);

      expect(await screen.findByText(appSettingsMessages.errorSavingTitle.defaultMessage)).toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
    });

    it('hide the graph setting while the app is off', async () => {
      renderSettings();
      const user = userEvent.setup();

      await user.click(await appSwitch());

      await waitFor(() =>
        expect(screen.queryByRole('checkbox', { name: messages.enableGraphLabel.defaultMessage }))
          .not.toBeInTheDocument()
      );
    });
  });

  describe('without the progress graph setting', () => {
    it('show only the app switch', async () => {
      renderSettings();

      expect(await appSwitch()).toBeChecked();
      expect(screen.queryByRole('checkbox', { name: messages.enableGraphLabel.defaultMessage })).not
        .toBeInTheDocument();
    });

    it('save the app turned off, leaving the graph setting alone', async () => {
      axiosMock.onPatch(courseAppsUrl).reply(200);
      renderSettings();
      const user = userEvent.setup();

      await user.click(await appSwitch());
      await save(user);

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(axiosMock.history.patch).toHaveLength(1);
      expect(axiosMock.history.patch[0].url).toBe(courseAppsUrl);
      expect(JSON.parse(axiosMock.history.patch[0].data)).toEqual({ id: 'progress', enabled: false });
    });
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
