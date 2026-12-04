import React from 'react';

import {
  initializeMocks,
  queryAllByTestId,
  queryAllByText,
  queryByRole,
  findByTestId,
  queryByTestId,
  findByText,
  queryByText,
  queryByLabelText,
  render,
  userEvent,
} from '@src/testUtils';
import { Formik } from 'formik';

import messages from '../../../messages';
import TopicItem from './TopicItem';

const appConfig = {
  discussionTopics: [
    { name: 'General', id: 'course' },
    { name: 'Edx', id: '13f106c6-6735-4e84-b097-0456cff55960' },
  ],
  divideDiscussionIds: [],
};

const generalTopic = {
  index: 0,
  name: 'General',
  onDelete: jest.fn(),
  id: 'course',
  hasError: false,
  onFocus: jest.fn(),
};

const additionalTopic = {
  index: 1,
  name: 'Edx',
  onDelete: jest.fn(),
  id: '13f106c6-6735-4e84-b097-0456cff55960',
  hasError: false,
  onFocus: jest.fn(),
};

describe('TopicItem', () => {
  let container;

  beforeEach(() => {
    initializeMocks();
  });

  const createComponent = (props) => {
    const wrapper = render(
      <Formik initialValues={appConfig}>
        <TopicItem {...props} />
      </Formik>,
    );
    container = wrapper.container;
  };

  test('displays a collapsible card for discussion topic', async () => {
    createComponent(generalTopic);

    expect(queryAllByTestId(container, 'course')).toHaveLength(1);
  });

  test('displays collapse view of general discussion topic', async () => {
    createComponent(generalTopic);

    const generalTopicNode = queryByTestId(container, 'course');
    expect(queryByLabelText(generalTopicNode, 'Expand')).toBeInTheDocument();
    expect(queryByLabelText(generalTopicNode, 'Collapse')).not.toBeInTheDocument();
    expect(queryByText(generalTopicNode, 'General')).toBeInTheDocument();
  });

  test('displays expand view of general discussion topic', async () => {
    const user = userEvent.setup();
    createComponent(generalTopic);

    const generalTopicNode = queryByTestId(container, 'course');
    await user.click(queryByLabelText(generalTopicNode, 'Expand'));

    expect(queryByLabelText(generalTopicNode, 'Expand')).not.toBeInTheDocument();
    expect(queryByLabelText(generalTopicNode, 'Collapse')).toBeInTheDocument();
    expect(queryByRole(generalTopicNode, 'button', { name: 'Delete Topic' })).not.toBeInTheDocument();
    expect(generalTopicNode.querySelector('input')).toBeInTheDocument();
  });

  test('displays expand view of additional discussion topic', async () => {
    const user = userEvent.setup();
    createComponent(additionalTopic);

    const topicCard = queryByTestId(container, '13f106c6-6735-4e84-b097-0456cff55960');
    await user.click(queryByLabelText(topicCard, 'Expand'));

    expect(queryByLabelText(topicCard, 'Expand')).not.toBeInTheDocument();
    expect(queryByLabelText(topicCard, 'Collapse')).toBeInTheDocument();
    expect(queryByRole(topicCard, 'button', { name: 'Delete Topic' })).toBeInTheDocument();
    expect(topicCard.querySelector('input')).toBeInTheDocument();
  });

  test('renders delete topic popup with providerName, label, helping text, a delete and a cancel button', async () => {
    const user = userEvent.setup();
    createComponent(additionalTopic);

    const topicCard = queryByTestId(container, '13f106c6-6735-4e84-b097-0456cff55960');
    await user.click(queryByLabelText(topicCard, 'Expand'));
    await user.click(queryByRole(topicCard, 'button', { name: 'Delete Topic' }));

    expect(queryAllByText(container, messages.discussionTopicDeletionLabel.defaultMessage)).toHaveLength(1);
    expect(queryByText(container, messages.discussionTopicDeletionLabel.defaultMessage)).toBeInTheDocument();
    expect(queryByText(container, messages.discussionTopicDeletionHelp.defaultMessage)).toBeInTheDocument();
    expect(queryByText(container, messages.discussionTopicDeletionHelp.defaultMessage)).toBeInTheDocument();
    expect(queryByText(container, messages.deleteButton.defaultMessage)).toBeInTheDocument();
    expect(queryByText(container, messages.cancelButton.defaultMessage)).toBeInTheDocument();
  });

  test('shows help text on field focus', async () => {
    const user = userEvent.setup();
    createComponent(additionalTopic);

    const topicCard = await findByTestId(container, '13f106c6-6735-4e84-b097-0456cff55960');
    await user.click(queryByLabelText(topicCard, 'Expand'));
    topicCard.querySelector('input').focus();

    await findByText(topicCard, messages.addTopicHelpText.defaultMessage);
  });
});
