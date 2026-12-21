import React, { createRef } from 'react';
import { getSiteConfig } from '@openedx/frontend-base';

import {
  act,
  addTestApp,
  fireEvent,
  initializeMocks,
  queryAllByText,
  findByLabelText,
  queryByLabelText,
  findByRole,
  queryByTestId,
  queryByText,
  render,
  screen,
  userEvent,
  waitForElementToBeRemoved,
} from '@src/testUtils';

import { instructorDashboardRole } from '@src/constants';
import { DivisionSchemes } from '@src/data/constants';
import { getDiscussionsProvidersUrl, getDiscussionsSettingsUrl } from '@src/pages-and-resources/discussions/data/api';
import { useDiscussionsSettings } from '@src/pages-and-resources/discussions/data/apiHooks';
import DiscussionsProvider, { useDiscussionsContext } from '@src/pages-and-resources/discussions/DiscussionsProvider';
import {
  generateProvidersApiResponse,
  legacyApiResponse,
} from '@src/pages-and-resources/discussions/factories/mockApiResponses';
import messages from '../../messages';
import OpenedXConfigForm from './OpenedXConfigForm';

const courseId = 'course-v1:edX+TestX+Test_Course';

/** Renders its children once the settings are loaded, like AppConfigForm does. */
// eslint-disable-next-line react/prop-types
const WhenSettingsLoaded = ({ children }) => {
  const { courseId: contextCourseId, selectedAppId } = useDiscussionsContext();
  const { isSuccess } = useDiscussionsSettings(contextCourseId, selectedAppId);
  return isSuccess ? children : null;
};

/** Shows the validation status that the settings step of the modal uses to mark itself incomplete. */
const ValidationStatus = () => {
  const { hasValidationError } = useDiscussionsContext();
  return <p>{hasValidationError ? 'Form has errors' : 'Form is valid'}</p>;
};
const defaultAppConfig = (divideDiscussionIds = []) => ({
  id: 'legacy',
  divideByCohorts: false,
  divideCourseTopicsByCohorts: false,
  alwaysDivideInlineDiscussions: false,
  discussionTopics: [
    { name: 'Edx', id: '13f106c6-6735-4e84-b097-0456cff55960' },
    { name: 'General', id: 'course' },
  ],
  divideDiscussionIds,
  postingRestrictions: 'scheduled',
  enableGradedUnits: undefined,
  enableInContext: true,
  groupAtSubsection: false,
  unitLevelVisibility: true,
  allowAnonymousPosts: false,
  allowAnonymousPostsPeers: false,
  reportedContentEmailNotifications: false,
  allowDivisionByUnit: false,
  restrictedDates: [],
  cohortsEnabled: false,
});
describe('OpenedXConfigForm', () => {
  let axiosMock;
  let container;
  let user;

  beforeEach(() => {
    user = userEvent.setup();
    ({ axiosMock } = initializeMocks());
  });

  const createComponent = async (onSubmit = jest.fn(), formRef = createRef(), legacy = true) => {
    const wrapper = render(
      <DiscussionsProvider courseId={courseId} path="/discussion">
        <WhenSettingsLoaded>
          <OpenedXConfigForm
            onSubmit={onSubmit}
            formRef={formRef}
            legacy={legacy}
          />
        </WhenSettingsLoaded>
        <ValidationStatus />
      </DiscussionsProvider>,
      // The provider being configured comes from the URL.
      { path: '/discussion/configure/:appId', params: { appId: 'legacy' } },
    );
    container = wrapper.container;
    await screen.findByTestId('legacyConfigForm');
    return container;
  };

  const mockApi = (mockResponse) => {
    axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(200, generateProvidersApiResponse());
    axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, mockResponse);
  };

  test('title rendering', async () => {
    mockApi(legacyApiResponse);
    await createComponent();
    expect(container.querySelector('h3')).toHaveTextContent('edX');
  });

  test('new Open edX provider config', async () => {
    mockApi({ ...legacyApiResponse, enable_in_context: true });
    await createComponent(jest.fn(), createRef(), false);
    expect(queryByText(container, messages.visibilityInContext.defaultMessage)).toBeInTheDocument();
    expect(queryByText(container, messages.gradedUnitPagesLabel.defaultMessage)).toBeInTheDocument();
    expect(queryByText(container, messages.groupInContextSubsectionLabel.defaultMessage)).toBeInTheDocument();
  });

  test('calls onSubmit when the formRef is submitted', async () => {
    const formRef = createRef();
    const handleSubmit = jest.fn();

    mockApi(legacyApiResponse);
    await createComponent(handleSubmit, formRef);

    await act(async () => {
      formRef.current.submit();
    });

    expect(handleSubmit).toHaveBeenCalledWith(
      // Because we use defaultAppConfig as the initialValues of the form, and we haven't changed
      // any of the form inputs, this exact object shape is returned back to us, so we're reusing
      // it here.  It's not supposed to be 'the same object', it just happens to be.
      {
        ...defaultAppConfig(),
        divideByCohorts: false,
        divisionScheme: DivisionSchemes.COHORT,
      },
    );
  });

  test('default field states are correct, including removal of folded sub-fields', async () => {
    mockApi({
      ...legacyApiResponse,
      plugin_configuration: {
        ...legacyApiResponse.plugin_configuration,
        divided_course_wide_discussions: [],
        available_division_schemes: [],
      },
    });
    await createComponent();
    const { divideDiscussionIds } = defaultAppConfig(['13f106c6-6735-4e84-b097-0456cff55960', 'course']);

    // DivisionByGroupFields

    expect(container.querySelector('#alert')).toBeInTheDocument();
    expect(container.querySelector('#divideByCohorts')).toBeInTheDocument();
    expect(container.querySelector('#divideByCohorts')).toBeDisabled();
    expect(container.querySelector('#divideCourseTopicsByCohorts')).not.toBeInTheDocument();

    divideDiscussionIds.forEach(id =>
      expect(
        container.querySelector(`#checkbox-${id}`),
      ).not.toBeInTheDocument()
    );

    // AnonymousPostingFields
    expect(
      container.querySelector('#allowAnonymousPostsPeers'),
    ).toBeInTheDocument();
    expect(container.querySelector('#allowAnonymousPostsPeers')).not.toBeChecked();

    // ReportedContentEmailNotifications
    expect(container.querySelector('#reportedContentEmailNotifications')).toBeInTheDocument();
    expect(container.querySelector('#reportedContentEmailNotifications')).not.toBeChecked();

    // Discussion Restriction Field
    expect(queryByText(container, messages.discussionRestrictionLabel.defaultMessage)).toBeInTheDocument();
  });

  test('links to the LMS instructor dashboard to enable cohorts', async () => {
    mockApi(legacyApiResponse);
    await createComponent();

    expect(screen.getByRole('link', { name: /instructor dashboard/ })).toHaveAttribute(
      'href',
      `${getSiteConfig().lmsBaseUrl}/courses/${courseId}/instructor`,
    );
  });

  test('links to the instructor dashboard of the site when an app provides it', async () => {
    addTestApp({
      routes: [{ path: '/instructor-dashboard/:courseId', handle: { roles: [instructorDashboardRole] } }],
    });
    mockApi(legacyApiResponse);
    await createComponent();

    const link = screen.getByRole('link', { name: /instructor dashboard/ });
    expect(link).toHaveAttribute('href', `/instructor-dashboard/${courseId}`);
    expect(link).toHaveAttribute('target', '_blank');
  });

  test('folded sub-fields are in the DOM when parents are enabled', async () => {
    mockApi({
      ...legacyApiResponse,
      plugin_configuration: {
        ...legacyApiResponse.plugin_configuration,
        allow_anonymous: true,
        reported_content_email_notifications: true,
        always_divide_inline_discussions: true,
        divided_course_wide_discussions: [],
        available_division_schemes: ['cohorts'],
      },
    });
    await createComponent();
    const { divideDiscussionIds } = defaultAppConfig(['13f106c6-6735-4e84-b097-0456cff55960', 'course']);

    // DivisionByGroupFields
    expect(container.querySelector('#divideByCohorts')).toBeInTheDocument();
    expect(container.querySelector('#divideByCohorts')).not.toBeChecked();
    expect(
      container.querySelector('#divideCourseTopicsByCohorts'),
    ).not.toBeInTheDocument();
    divideDiscussionIds.forEach(id =>
      expect(
        container.querySelector(`#checkbox-${id}`),
      ).not.toBeInTheDocument()
    );

    // AnonymousPostingFields
    expect(
      container.querySelector('#allowAnonymousPostsPeers'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('#allowAnonymousPostsPeers'),
    ).not.toBeChecked();

    // ReportedContentEmailNotifications
    expect(container.querySelector('#reportedContentEmailNotifications')).toBeInTheDocument();
    expect(container.querySelector('#reportedContentEmailNotifications')).toBeChecked();
  });

  test(
    'folded discussion topics are in the DOM when divideByCohorts and divideCourseWideTopics are enabled',
    async () => {
      mockApi({
        ...legacyApiResponse,
        plugin_configuration: {
          ...legacyApiResponse.plugin_configuration,
          allow_anonymous: true,
          reported_content_email_notifications: true,
          always_divide_inline_discussions: true,
          divided_course_wide_discussions: ['13f106c6-6735-4e84-b097-0456cff55960', 'course'],
        },
      });
      await createComponent();
      const { divideDiscussionIds } = defaultAppConfig(['13f106c6-6735-4e84-b097-0456cff55960', 'course']);

      // DivisionByGroupFields
      expect(container.querySelector('#divideByCohorts')).toBeInTheDocument();
      expect(container.querySelector('#divideByCohorts')).not.toBeChecked();
      expect(container.querySelector('#divideCourseTopicsByCohorts')).not.toBeInTheDocument();
      divideDiscussionIds.forEach(id => {
        expect(container.querySelector(`#checkbox-${id}`)).not.toBeInTheDocument();
      });
    },
  );

  const updateTopicName = async (topicId, topicName) => {
    const topicCard = queryByTestId(container, topicId);

    await act(async () => {
      await user.click(queryByLabelText(topicCard, 'Expand'));
    });
    const topicInput = topicCard.querySelector('input');
    topicInput.focus();
    await act(async () => {
      fireEvent.change(topicInput, { target: { value: topicName } });
    });
    topicInput.blur();

    return topicCard;
  };

  const assertTopicNameRequiredValidation = (topicCard, expectExists = true) => {
    const error = queryByText(topicCard, messages.discussionTopicRequired.defaultMessage);
    if (expectExists) { expect(error).toBeInTheDocument(); }
    else { expect(error).not.toBeInTheDocument(); }
  };

  const assertDuplicateTopicNameValidation = async (topicCard, expectExists = true) => {
    const error = queryByText(topicCard, messages.discussionTopicNameAlreadyExist.defaultMessage);
    if (expectExists) { expect(error).toBeInTheDocument(); }
    else { expect(error).not.toBeInTheDocument(); }
  };

  const assertHasErrorValidation = (expectExists = true) => {
    expect(screen.getByText(expectExists ? 'Form has errors' : 'Form is valid')).toBeInTheDocument();
  };

  test(
    'show required error on field when leaving empty topic name',
    async () => {
      mockApi(legacyApiResponse);
      await createComponent();

      const topicCard = await updateTopicName('13f106c6-6735-4e84-b097-0456cff55960', '');
      await waitForElementToBeRemoved(queryByText(topicCard, messages.addTopicHelpText.defaultMessage));
      assertTopicNameRequiredValidation(topicCard);
      assertHasErrorValidation();
    },
  );

  test('check field is not collapsible in case of error', async () => {
    mockApi(legacyApiResponse);
    await createComponent();

    const topicCard = await updateTopicName('13f106c6-6735-4e84-b097-0456cff55960', '');
    const collapseButton = queryByLabelText(topicCard, 'Collapse');
    await act(async () => user.click(collapseButton));

    expect(collapseButton).toBeInTheDocument();
  });

  describe('Duplicate validation test cases', () => {
    let topicCard;
    let duplicateTopicCard;

    beforeEach(async () => {
      mockApi(legacyApiResponse);
      await createComponent();

      topicCard = await updateTopicName('course', 'edx');
      duplicateTopicCard = await updateTopicName('13f106c6-6735-4e84-b097-0456cff55960', 'EDX');
    });

    test('show duplicate errors on fields when passing duplicate topic name', async () => {
      await assertDuplicateTopicNameValidation(topicCard);
      await assertDuplicateTopicNameValidation(duplicateTopicCard);
      assertHasErrorValidation();
    });

    test('check duplicate error is removed on fields when name is fixed', async () => {
      const duplicateTopicInput = duplicateTopicCard.querySelector('input');
      duplicateTopicInput.focus();
      await act(async () => {
        await user.type(duplicateTopicInput, 'valid');
      });
      duplicateTopicInput.blur();

      await waitForElementToBeRemoved(
        queryAllByText(topicCard, messages.discussionTopicNameAlreadyExist.defaultMessage),
      );

      await assertDuplicateTopicNameValidation(duplicateTopicCard, false);
      await assertDuplicateTopicNameValidation(topicCard, false);
      assertHasErrorValidation(false);
    });

    test('check duplicate error is removed on deleting duplicate topic', async () => {
      await user.click(
        await findByLabelText(duplicateTopicCard, messages.deleteAltText.defaultMessage, { selector: 'button' }),
      );
      await user.click(
        await findByRole(container, 'button', { name: messages.deleteButton.defaultMessage }),
      );
      await waitForElementToBeRemoved(queryByText(topicCard, messages.discussionTopicNameAlreadyExist.defaultMessage));

      expect(duplicateTopicCard).not.toBeInTheDocument();
      await assertDuplicateTopicNameValidation(topicCard, false);
      assertHasErrorValidation(false);
    });
  });
});
