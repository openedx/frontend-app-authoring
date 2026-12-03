import React from 'react';

import {
  act,
  fireEvent,
  initializeMocks,
  queryAllByTestId,
  queryByTestId,
  queryByText,
  render,
  userEvent,
  waitFor,
  queryByLabelText,
} from '@src/testUtils';
import { Formik } from 'formik';

import { getDiscussionsProvidersUrl } from '@src/pages-and-resources/discussions/data/api';
import DiscussionsProvider from '@src/pages-and-resources/discussions/DiscussionsProvider';
import { generateProvidersApiResponse } from '@src/pages-and-resources/discussions/factories/mockApiResponses';
import OpenedXConfigFormProvider from '../../openedx/OpenedXConfigFormProvider';
import messages from '../../../messages';
import DiscussionTopics from './DiscussionTopics';

const appConfig = {
  id: 'legacy',
  divideByCohorts: false,
  divideCourseTopicsByCohorts: false,
  discussionTopics: [
    { name: 'General', id: 'course' },
    { name: 'Edx', id: '13f106c6-6735-4e84-b097-0456cff55960' },
  ],
  divideDiscussionIds: [],
  allowAnonymousPosts: false,
  allowAnonymousPostsPeers: false,
  reportedContentEmailNotifications: false,
  allowDivisionByUnit: false,
  restrictedDates: [],
};

const contextValue = {
  discussionTopicErrors: [false, false],
  validDiscussionTopics: [
    { name: 'General', id: 'course' },
    { name: 'Edx', id: '13f106c6-6735-4e84-b097-0456cff55960' },
  ],
  setValidDiscussionTopics: jest.fn(),
};

const courseId = 'course-v1:edX+TestX+Test_Course';

describe('DiscussionTopics', () => {
  let container;
  beforeEach(() => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(200, generateProvidersApiResponse(false, 'legacy'));
  });

  const createComponent = (data) => {
    const wrapper = render(
      <DiscussionsProvider courseId={courseId} path="/discussion">
        <OpenedXConfigFormProvider value={contextValue}>
          <Formik initialValues={data}>
            <DiscussionTopics />
          </Formik>
        </OpenedXConfigFormProvider>
      </DiscussionsProvider>,
    );
    container = wrapper.container;
  };

  test('renders each discussion topic correctly', async () => {
    createComponent(appConfig);
    await waitFor(() => {
      expect(queryAllByTestId(container, 'course')).toHaveLength(1);
      expect(queryAllByTestId(container, '13f106c6-6735-4e84-b097-0456cff55960')).toHaveLength(1);
    });
  });

  test('renders discussion topic heading, label and helping text', async () => {
    createComponent(appConfig);
    await waitFor(() => {
      expect(queryByText(container, messages.discussionTopics.defaultMessage)).toBeInTheDocument();
      expect(queryByText(container, messages.discussionTopicsLabel.defaultMessage)).toBeInTheDocument();
      expect(queryByText(container, messages.discussionTopicsHelp.defaultMessage)).toBeInTheDocument();
    });
  });

  test('add topic button is rendered correctly', async () => {
    createComponent(appConfig);
    await waitFor(() => {
      expect(queryByText(container, messages.addTopicButton.defaultMessage, { selector: 'button' }))
        .toBeInTheDocument();
    });
  });

  test('calls "onClick" callback when add topic button is clicked', async () => {
    createComponent(appConfig);

    const addTopicButton = queryByText(container, messages.addTopicButton.defaultMessage, { selector: 'button' });
    await waitFor(async () => {
      expect(queryByText(container, messages.configureAdditionalTopic.defaultMessage)).not.toBeInTheDocument();
      await act(async () => fireEvent.click(addTopicButton));
      expect(queryByText(container, messages.configureAdditionalTopic.defaultMessage)).toBeInTheDocument();
    });
  });

  test('updates discussion topic name', async () => {
    const user = userEvent.setup();
    createComponent(appConfig);
    const topicCard = queryByTestId(container, '13f106c6-6735-4e84-b097-0456cff55960');

    await act(async () => user.click(queryByLabelText(topicCard, 'Expand')));
    await act(async () => {
      fireEvent.change(topicCard.querySelector('input'), { target: { value: 'new name' } });
    });
    await act(async () => user.click(queryByLabelText(topicCard, 'Collapse')));

    expect(queryByText(topicCard, 'new name')).toBeInTheDocument();
  });
});
