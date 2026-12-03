import {
  initializeMocks,
  render,
  screen,
} from '@src/testUtils';
import userEvent from '@testing-library/user-event';
import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';

import { clipboardUnit } from '../../../../__mocks__';
import { getCourseSectionVerticalApiUrl } from '../../../data/api';
import { getClipboardUrl } from '../../../../generic/data/api';
import { courseSectionVerticalMock } from '../../../__mocks__';
import messages from '../../messages';
import ActionButtons from './ActionButtons';

let axiosMock;
const blockId = '123';

const renderComponent = (props = {}) => {
  const WrapperProvider = ({ children }) => (
    <CourseAuthoringProvider courseId={'courseId'}>{children}</CourseAuthoringProvider>
  );
  return render(
    <ActionButtons {...props} />,
    {
      extraWrapper: WrapperProvider,
      path: '/course/:courseId/container/:blockId',
      params: { courseId: 'courseId', blockId },
    },
  );
};

describe('<ActionButtons />', () => {
  let validateUserPermissionsMock;
  beforeEach(async () => {
    const mocks = initializeMocks();

    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    validateUserPermissionsMock = mocks.validateUserPermissionsMock;
    validateUserPermissionsMock.mockResolvedValue({
      canEditCourseContent: true,
      canPublishCourseContent: true,
    });

    axiosMock = mocks.axiosMock;
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(blockId))
      .reply(200, {
        ...courseSectionVerticalMock,
        xblock_info: {
          ...courseSectionVerticalMock.xblock_info,
          enable_copy_paste_units: true,
        },
      });
    axiosMock
      .onPost(getClipboardUrl())
      .reply(200, clipboardUnit);
    axiosMock
      .onGet(getClipboardUrl())
      .reply(200, clipboardUnit);
  });

  it('render ActionButtons component with Copy to clipboard', async () => {
    renderComponent();

    const copyXBlockBtn = await screen.findByRole('button', {
      name: messages.actionButtonCopyUnitTitle.defaultMessage,
    });
    expect(copyXBlockBtn).toBeInTheDocument();
  });

  it('click on the Copy to clipboard button updates clipboardData', async () => {
    const user = userEvent.setup();
    renderComponent();

    // The Publish button shows once the unit has loaded.
    await screen.findByRole('button', { name: messages.actionButtonPublishTitle.defaultMessage });
    const copyXBlockBtn = screen.getByRole('button', {
      name: messages.actionButtonCopyUnitTitle.defaultMessage,
    });

    await user.click(copyXBlockBtn);
    expect(axiosMock.history.post.length).toBe(1);
    expect(axiosMock.history.post[0].data).toBe(
      JSON.stringify({ usage_key: courseSectionVerticalMock.xblock_info.id }),
    );
  });

  it('hides the Publish button when the user cannot publish course content', async () => {
    validateUserPermissionsMock.mockResolvedValue({
      canEditCourseContent: true,
      canPublishCourseContent: false,
    });
    renderComponent();
    expect(
      await screen.findByRole('button', { name: messages.actionButtonCopyUnitTitle.defaultMessage }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: messages.actionButtonPublishTitle.defaultMessage }),
    ).not.toBeInTheDocument();
  });

  it('hides the Discard changes and Copy buttons when the user cannot edit course content', async () => {
    validateUserPermissionsMock.mockResolvedValue({
      canEditCourseContent: false,
      canPublishCourseContent: true,
    });
    renderComponent();
    expect(
      await screen.findByRole('button', { name: messages.actionButtonPublishTitle.defaultMessage }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: messages.actionButtonDiscardChangesTitle.defaultMessage }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: messages.actionButtonCopyUnitTitle.defaultMessage }),
    ).not.toBeInTheDocument();
  });
});
