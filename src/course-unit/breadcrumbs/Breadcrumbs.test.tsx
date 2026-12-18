import userEvent from '@testing-library/user-event';
import {
  initializeMocks,
  render,
  screen,
} from '../../testUtils';

import { getCourseSectionVerticalApiUrl } from '../data/api';
import { getApiWaffleFlagsUrl } from '../../data/api';
import { courseSectionVerticalMock } from '../__mocks__';
import Breadcrumbs from './Breadcrumbs';

let axiosMock;
const courseId = '123';
const unitId = 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@unit';
const parentUnitId = '456';
const mockNavigate = jest.fn();
const breadcrumbsExpected = {
  section: {
    id: 'block-v1:edX+DemoX+Demo_Course+type@chapter+block@interactive_demonstrations',
    displayName: 'Example Week 1: Getting Started',
  },
  subsection: {
    displayName: 'Lesson 1 - Getting Started',
  },
};

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const renderComponent = () =>
  render(
    <Breadcrumbs courseId={courseId} unitId={unitId} parentUnitId={parentUnitId} />,
  );

describe('<Breadcrumbs />', () => {
  beforeEach(async () => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;

    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(unitId))
      .reply(200, courseSectionVerticalMock);
    axiosMock
      .onGet(getApiWaffleFlagsUrl(courseId))
      .reply(200, {});
  });

  it('render Breadcrumbs component correctly', async () => {
    renderComponent();

    expect(await screen.findByText(breadcrumbsExpected.section.displayName)).toBeInTheDocument();
    expect(screen.getByText(breadcrumbsExpected.subsection.displayName)).toBeInTheDocument();
  });

  it('render Breadcrumbs with many ancestors items correctly', async () => {
    axiosMock
      .onGet(getCourseSectionVerticalApiUrl(unitId))
      .reply(200, {
        ...courseSectionVerticalMock,
        ancestor_xblocks: [
          {
            children: [
              {
                ...courseSectionVerticalMock.ancestor_xblocks[0],
                display_name: 'Some module unit 1',
              },
              {
                ...courseSectionVerticalMock.ancestor_xblocks[1],
                display_name: 'Some module unit 2',
              },
            ],
            title: 'Some module',
            is_last: false,
          },
          ...courseSectionVerticalMock.ancestor_xblocks,
        ],
      });
    renderComponent();

    expect(await screen.findByText('Some module')).toBeInTheDocument();
    expect(screen.getByText(breadcrumbsExpected.section.displayName)).toBeInTheDocument();
    expect(screen.getByText(breadcrumbsExpected.subsection.displayName)).toBeInTheDocument();
  });

  it('render Breadcrumbs\'s dropdown menus correctly', async () => {
    const user = userEvent.setup();
    renderComponent();

    expect(await screen.findByText(breadcrumbsExpected.section.displayName)).toBeInTheDocument();
    expect(screen.getByText(breadcrumbsExpected.subsection.displayName)).toBeInTheDocument();
    expect(screen.queryAllByTestId('breadcrumbs-section-dropdown-item')).toHaveLength(0);
    expect(screen.queryAllByTestId('breadcrumbs-subsection-dropdown-item')).toHaveLength(0);

    await user.click(screen.getByText(breadcrumbsExpected.section.displayName));
    expect(await screen.findAllByTestId('breadcrumbs-dropdown-item-level-0')).toHaveLength(5);

    await user.click(screen.getByText(breadcrumbsExpected.subsection.displayName));
    expect(await screen.findAllByTestId('breadcrumbs-dropdown-item-level-1')).toHaveLength(2);
  });

  it('navigates to the first unit in subsection via the intermediate subsection redirect page', async () => {
    const user = userEvent.setup();
    // eslint-disable-next-line @typescript-eslint/naming-convention
    const { ancestor_xblocks } = courseSectionVerticalMock;
    const displayName = ancestor_xblocks[1].children[0].display_name;
    const subsectionId = 'block-v1+edX+DemoX+Demo_Course+type@sequential+block@19a30717eff543078a5d94ae9d6c18a5';
    const expectedUrl = `/course/${courseId}/subsection/${subsectionId}`;
    renderComponent();

    const dropdownBtn = await screen.findByText(breadcrumbsExpected.subsection.displayName);
    await user.click(dropdownBtn);

    const dropdownItem = screen.getByRole('link', { name: displayName });
    await user.click(dropdownItem);
    expect(dropdownItem).toHaveAttribute('href', expectedUrl);
  });

  it('navigates using the new course outline page when the waffle flag is enabled', async () => {
    const user = userEvent.setup();
    // eslint-disable-next-line @typescript-eslint/naming-convention
    const { ancestor_xblocks: [{ children: [{ display_name, url }] }] } = courseSectionVerticalMock;
    renderComponent();

    const dropdownBtn = await screen.findByText(breadcrumbsExpected.section.displayName);
    await user.click(dropdownBtn);

    const dropdownItem = screen.getByRole('link', { name: display_name });
    await user.click(dropdownItem);
    expect(dropdownItem).toHaveAttribute('href', url);
  });
});
