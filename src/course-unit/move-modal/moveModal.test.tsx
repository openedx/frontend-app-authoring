import MockAdapter from 'axios-mock-adapter';
import { camelCaseObject } from '@edx/frontend-platform';

import userEvent from '@testing-library/user-event';
import {
  initializeMocks,
  render,
  screen,
  waitFor,
  within,
} from '../../testUtils';
import { getCourseOutlineInfoUrl } from '../data/api';
import { courseOutlineInfoMock } from '../__mocks__';
import { CourseUnitProvider } from '../CourseUnitContext';
import { IframeProvider } from '../../generic/hooks/context/iFrameContext';
import { IXBlock } from './interfaces';
import MoveModal from './index';
import messages from './messages';

let axiosMock: MockAdapter;
const courseId = '1234567890';
const blockId = 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@unit';
const closeModalMockFn = jest.fn() as jest.MockedFunction<() => void>;
const openModalMockFn = jest.fn() as jest.MockedFunction<() => void>;
const scrollToMockFn = jest.fn() as jest.MockedFunction<() => void>;
const sections: IXBlock[] = camelCaseObject(courseOutlineInfoMock)?.childInfo.children || [];
const subsections: IXBlock[] = sections[1]?.childInfo?.children || [];
const units: IXBlock[] = subsections[1]?.childInfo?.children || [];
const components: IXBlock[] = units[0]?.childInfo?.children || [];

const renderModal = (props?: any) =>
  render(
    <IframeProvider>
      <CourseUnitProvider blockId={blockId}>
        <MoveModal
          isOpenModal
          closeModal={closeModalMockFn}
          openModal={openModalMockFn}
          courseId={courseId}
          {...props}
        />
      </CourseUnitProvider>
    </IframeProvider>,
    {
      path: '/course/:courseId/container/:blockId',
      params: { courseId, blockId },
    },
  );

const renderComponent = async (props?: any) => {
  const result = renderModal(props);
  // Wait for the outline to load
  await screen.findByLabelText('Course Outline breadcrumb');
  return result;
};

describe('<MoveModal />', () => {
  beforeEach(async () => {
    const mocks = initializeMocks();

    window.scrollTo = scrollToMockFn;
    axiosMock = mocks.axiosMock;
    axiosMock
      .onGet(getCourseOutlineInfoUrl(courseId))
      .reply(200, courseOutlineInfoMock);
  });

  it('renders loading indicator correctly', async () => {
    renderModal();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    await screen.findByLabelText('Course Outline breadcrumb');
  });

  it('does not load the outline while closed', () => {
    renderModal({ isOpenModal: false });
    expect(axiosMock.history.get.filter((request) => request.url === getCourseOutlineInfoUrl(courseId)))
      .toHaveLength(0);
  });

  it('renders component properly', async () => {
    const user = userEvent.setup();
    const { getByText, getByRole, getByTestId } = await renderComponent();
    const breadcrumbs: HTMLElement = screen.getByLabelText('Course Outline breadcrumb');
    const categoryIndicator: HTMLElement = getByTestId('move-xblock-modal-category');

    expect(getByText(messages.moveModalTitle.defaultMessage.replace(' {displayName}', ''))).toBeInTheDocument();
    expect(
      within(breadcrumbs).getByText(messages.moveModalBreadcrumbsBaseCategory.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(categoryIndicator).getByText(messages.moveModalBreadcrumbsSections.defaultMessage),
    ).toBeInTheDocument();
    expect(getByRole('button', { name: messages.moveModalSubmitButton.defaultMessage })).toBeInTheDocument();
    expect(getByRole('button', { name: messages.moveModalCancelButton.defaultMessage })).toBeInTheDocument();

    await user.click(getByRole('button', { name: messages.moveModalCancelButton.defaultMessage }));
    expect(closeModalMockFn).toHaveBeenCalledTimes(1);
  });

  it('correctly navigates through the structure list', async () => {
    const user = userEvent.setup();
    const { getByText, getByRole, getByTestId } = await renderComponent();
    const breadcrumbs: HTMLElement = screen.getByLabelText('Course Outline breadcrumb');
    const categoryIndicator: HTMLElement = getByTestId('move-xblock-modal-category');

    expect(
      within(breadcrumbs).getByText(messages.moveModalBreadcrumbsBaseCategory.defaultMessage),
    ).toBeInTheDocument();
    expect(
      within(categoryIndicator).getByText(messages.moveModalBreadcrumbsSections.defaultMessage),
    ).toBeInTheDocument();
    sections.forEach((section) => {
      expect(getByText(section.displayName)).toBeInTheDocument();
    });
    await user.click(getByRole('button', { name: new RegExp(sections[1].displayName, 'i') }));
    await waitFor(() => {
      expect(
        within(categoryIndicator).getByText(messages.moveModalBreadcrumbsSubsections.defaultMessage),
      ).toBeInTheDocument();
      expect(within(breadcrumbs).getByText(sections[1].displayName)).toBeInTheDocument();
      subsections.forEach((subsection) => {
        expect(getByRole('button', { name: new RegExp(subsection.displayName, 'i') })).toBeInTheDocument();
      });
    });
    await user.click(getByRole('button', { name: new RegExp(subsections[1].displayName, 'i') }));
    await waitFor(() => {
      expect(
        within(categoryIndicator).getByText(messages.moveModalBreadcrumbsUnits.defaultMessage),
      ).toBeInTheDocument();
      expect(within(breadcrumbs).getByText(subsections[1].displayName)).toBeInTheDocument();
      units.forEach((unit) => {
        expect(getByRole('button', { name: new RegExp(unit.displayName, 'i') })).toBeInTheDocument();
      });
    });
    await user.click(getByRole('button', { name: new RegExp(units[0].displayName, 'i') }));
    await waitFor(() => {
      expect(
        within(categoryIndicator).getByText(messages.moveModalBreadcrumbsComponents.defaultMessage),
      ).toBeInTheDocument();
      expect(within(breadcrumbs).getByText(units[0].displayName)).toBeInTheDocument();
      components.forEach((component) => {
        if (component.displayName) {
          expect(getByText(component.displayName)).toBeInTheDocument();
        }
      });
    });
  });

  it('correctly navigates using breadcrumbs', async () => {
    const user = userEvent.setup();
    const { getByRole, findByRole, getByTestId } = await renderComponent();
    const breadcrumbs: HTMLElement = screen.getByLabelText('Course Outline breadcrumb');
    const categoryIndicator: HTMLElement = getByTestId('move-xblock-modal-category');

    await user.click(await findByRole('button', { name: new RegExp(sections[1].displayName, 'i') }));
    await user.click(await findByRole('button', { name: new RegExp(subsections[1].displayName, 'i') }));
    await user.click(within(breadcrumbs).getByText(sections[1].displayName));

    await waitFor(() => {
      expect(
        within(categoryIndicator).getByText(messages.moveModalBreadcrumbsSubsections.defaultMessage),
      ).toBeInTheDocument();
      expect(within(breadcrumbs).getByText(sections[1].displayName)).toBeInTheDocument();
      subsections.forEach((subsection) => (
        expect(getByRole('button', { name: new RegExp(subsection.displayName, 'i') })).toBeInTheDocument()
      ));
    });
  });

  it('renders empty message when no components are provided', async () => {
    const user = userEvent.setup();
    const { getByText, getByRole } = await renderComponent();

    await waitFor(async () => {
      await user.click(getByRole('button', { name: new RegExp(sections[1].displayName, 'i') }));
      await user.click(getByRole('button', { name: new RegExp(subsections[1].displayName, 'i') }));
    });

    await waitFor(async () => {
      const unitBtn = getByRole('button', { name: new RegExp(units[7].displayName, 'i') });
      await user.click(unitBtn);
    });

    await waitFor(() => {
      expect(getByText(
        messages.moveModalEmptyCategoryText.defaultMessage
          .replace('{category}', 'unit')
          .replace('{categoryText}', 'components'),
      )).toBeInTheDocument();
    });
  });
});
