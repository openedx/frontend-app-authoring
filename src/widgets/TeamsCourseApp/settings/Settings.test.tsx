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

import TeamSettings from './Settings';
import messages from './messages';

const courseId = 'course-v1:edX+TestX+Test_Course';
const courseAppsUrl = `${getCourseAppsApiUrl()}/${courseId}`;
const advancedSettingsUrl = getCourseAdvancedSettingsApiUrl(courseId);

const projectGroup = {
  id: 'group-1',
  name: 'Projects',
  description: 'Teams for the final project',
  type: 'open',
  max_team_size: null,
  user_partition_id: null,
};

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
const onClose = jest.fn();
// jsdom has no scrollIntoView, and the modal scrolls to the error alert when saving fails.
window.HTMLElement.prototype.scrollIntoView = jest.fn();

const renderSettings = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <PagesAndResourcesProvider courseId={courseId}>
        <TeamSettings onClose={onClose} />
      </PagesAndResourcesProvider>
    </CourseAuthoringProvider>,
  );

const mockSettings = (
  { enabled = true, teamSets = [projectGroup] }: { enabled?: boolean; teamSets?: object[]; } = {},
) => {
  axiosMock.onGet(courseAppsUrl).reply(200, [{ id: 'teams', name: 'Teams', enabled }]);
  axiosMock.onGet(advancedSettingsUrl).reply(200, {
    teams_configuration: { value: { enabled, max_team_size: 5, team_sets: teamSets } },
  });
};

const maxTeamSizeField = () => screen.findByLabelText(messages.maxTeamSize.defaultMessage);
const save = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: appSettingsMessages.save.defaultMessage }));

describe('the teams settings', () => {
  beforeEach(() => {
    onClose.mockClear();
    ({ axiosMock } = initializeMocks());
  });

  it('open with the current values', async () => {
    mockSettings();
    renderSettings();

    expect(await screen.findByRole('dialog', { name: messages.heading.defaultMessage })).toBeInTheDocument();
    expect(await maxTeamSizeField()).toHaveValue(5);
    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByText('Teams for the final project')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /^Teams/ })).toBeChecked();
  });

  it('save a new max team size, with the groups, and close', async () => {
    mockSettings();
    axiosMock.onPatch(advancedSettingsUrl).reply(200, {});
    renderSettings();
    const user = userEvent.setup();

    await user.clear(await maxTeamSizeField());
    await user.type(await maxTeamSizeField(), '8');
    await save(user);

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(axiosMock.history.patch).toHaveLength(1);
    expect(axiosMock.history.patch[0].url).toBe(advancedSettingsUrl);
    expect(JSON.parse(axiosMock.history.patch[0].data)).toEqual({
      teams_configuration: {
        value: {
          enabled: true,
          max_team_size: 8,
          team_sets: [projectGroup],
        },
      },
    });
  });

  it('show an error, and stay open, when saving fails', async () => {
    mockSettings();
    axiosMock.onPatch(advancedSettingsUrl).reply(500);
    renderSettings();
    const user = userEvent.setup();

    await user.clear(await maxTeamSizeField());
    await user.type(await maxTeamSizeField(), '8');
    await save(user);

    expect(await screen.findByText(appSettingsMessages.errorSavingTitle.defaultMessage)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('close on Cancel, saving nothing', async () => {
    mockSettings();
    renderSettings();
    const user = userEvent.setup();
    await maxTeamSizeField();

    await user.click(screen.getByRole('button', { name: appSettingsMessages.cancel.defaultMessage }));

    expect(onClose).toHaveBeenCalled();
    expect(axiosMock.history.patch).toHaveLength(0);
  });

  describe('do not save, and say why,', () => {
    it.each([
      ['', messages.maxTeamSizeEmpty.defaultMessage],
      ['0', messages.maxTeamSizeInvalid.defaultMessage],
      ['501', 'Max team size cannot be greater than 500'],
    ])('with a max team size of "%s"', async (value, error) => {
      mockSettings();
      renderSettings();
      const user = userEvent.setup();

      await user.clear(await maxTeamSizeField());
      if (value) {
        await user.type(await maxTeamSizeField(), value);
      }
      await save(user);

      expect(await screen.findByText(error)).toBeInTheDocument();
      expect(axiosMock.history.patch).toHaveLength(0);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('with a new group that has no name or description', async () => {
      mockSettings();
      renderSettings();
      const user = userEvent.setup();

      await user.click(await screen.findByRole('button', { name: messages.addGroup.defaultMessage }));
      await save(user);

      expect(await screen.findByText(messages.groupFormNameEmpty.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(messages.groupFormDescriptionError.defaultMessage)).toBeInTheDocument();
      expect(axiosMock.history.patch).toHaveLength(0);
    });

    it('with two groups of the same name', async () => {
      mockSettings();
      renderSettings();
      const user = userEvent.setup();

      await user.click(await screen.findByRole('button', { name: messages.addGroup.defaultMessage }));
      await user.type(screen.getByLabelText(messages.groupFormNameLabel.defaultMessage), 'Projects');
      await user.type(screen.getByLabelText(messages.groupFormDescriptionLabel.defaultMessage), 'More projects');
      await save(user);

      expect(await screen.findByText(messages.groupFormNameExists.defaultMessage)).toBeInTheDocument();
      expect(axiosMock.history.patch).toHaveLength(0);
    });

    it('when turning teams on without a group', async () => {
      mockSettings({ enabled: false, teamSets: [] });
      renderSettings();
      const user = userEvent.setup();

      await user.click(await screen.findByRole('checkbox', { name: /^Teams/ }));
      await save(user);

      expect(await screen.findByText(messages.noGroupsErrorTitle.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(messages.noGroupsErrorMessage.defaultMessage)).toBeInTheDocument();
      expect(axiosMock.history.patch).toHaveLength(0);
    });
  });

  it('save a new group, and close', async () => {
    mockSettings({ teamSets: [] });
    axiosMock.onPatch(advancedSettingsUrl).reply(200, {});
    renderSettings();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: messages.addGroup.defaultMessage }));
    await user.type(screen.getByLabelText(messages.groupFormNameLabel.defaultMessage), 'Study groups');
    await user.type(screen.getByLabelText(messages.groupFormDescriptionLabel.defaultMessage), 'For studying');
    await save(user);

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const { teams_configuration: { value } } = JSON.parse(axiosMock.history.patch[0].data);
    expect(value.team_sets).toEqual([{
      // A new group gets an ID of its own.
      id: expect.any(String),
      name: 'Study groups',
      description: 'For studying',
      type: 'open',
      max_team_size: null,
      user_partition_id: null,
    }]);
  });
});
