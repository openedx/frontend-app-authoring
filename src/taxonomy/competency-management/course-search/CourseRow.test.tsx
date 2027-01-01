import { buildOutlineIndex } from '@src/course-outline/__mocks__';
import { getCourseOutlineIndexApiUrl } from '@src/course-outline/data';
import type { Course } from '@src/studio-home/data/api';
import {
  act,
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import { MockCompetencyAssociationsProvider, type MockCompetencyAssociationsOverrides } from '../__mocks__';
import CourseRow from './CourseRow';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

const course: Course = {
  courseKey: 'course-v1:OrgX+CS101+2024',
  displayName: 'Intro to Testing',
  lmsLink: null,
  number: 'CS101',
  org: 'OrgX',
  rerunLink: null,
  run: '2024',
  url: '/course/course-v1:OrgX+CS101+2024',
};

const outlineApiUrl = getCourseOutlineIndexApiUrl(course.courseKey);
const archivedMessage = /This course's rules for this competency were archived/;

const outline = buildOutlineIndex({
  sections: [
    {
      id: 'section-1',
      displayName: 'Section 1',
      children: [
        { id: 'sub-1a', displayName: 'Subsection 1A', overrides: { graded: true } },
      ],
    },
  ],
});

const outlineRequests = () => axiosMock.history.get.filter((req) => req.url === outlineApiUrl);

const buildRow = (contextValue: MockCompetencyAssociationsOverrides = {}) => (
  <MockCompetencyAssociationsProvider value={contextValue}>
    <CourseRow course={course} />
  </MockCompetencyAssociationsProvider>
);

const renderRow = (contextValue: MockCompetencyAssociationsOverrides = {}) => render(buildRow(contextValue));

describe('<CourseRow />', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    axiosMock.onGet(outlineApiUrl).reply(200, outline);
  });

  it('shows the archived message, and requests no outline, when the course group is archived', async () => {
    const user = userEvent.setup();
    renderRow({ isCourseGroupArchived: (courseId) => courseId === course.courseKey });

    await user.click(screen.getByRole('button', { name: 'Expand' }));

    const message = screen.getByText(archivedMessage);
    expect(message).toHaveTextContent(
      'This course\'s rules for this competency were archived, so no new competency criteria associations can be '
        + 'added. This applies only to this course run. Learners\' recorded progress is kept.',
    );
    // The message is a status with its live region off, and no ancestor is a live region.
    expect(screen.getByRole('status')).toBe(message);
    expect(message).toHaveAttribute('aria-live', 'off');
    for (let element = message.parentElement; element; element = element.parentElement) {
      expect(element).not.toHaveAttribute('aria-live');
      expect(element).not.toHaveAttribute('role', 'status');
      expect(element).not.toHaveAttribute('role', 'alert');
    }
    expect(screen.queryByText('Section 1')).not.toBeInTheDocument();
    expect(outlineRequests()).toHaveLength(0);
  });

  it('puts the archived message next in the Tab order after the disclosure control', async () => {
    const user = userEvent.setup();
    renderRow({ isCourseGroupArchived: (courseId) => courseId === course.courseKey });

    await user.tab();
    await user.keyboard('{Enter}');

    // Expanding leaves focus on the control, so the same key collapses the row again.
    const collapseButton = screen.getByRole('button', { name: 'Collapse' });
    expect(collapseButton).toHaveFocus();

    await user.tab();
    expect(screen.getByText(archivedMessage)).toHaveFocus();

    await user.tab({ shift: true });
    expect(collapseButton).toHaveFocus();
  });

  it('shows the archived message again after collapsing and expanding', async () => {
    const user = userEvent.setup();
    renderRow({ isCourseGroupArchived: (courseId) => courseId === course.courseKey });

    await user.click(screen.getByRole('button', { name: 'Expand' }));
    await user.click(screen.getByRole('button', { name: 'Collapse' }));
    expect(screen.queryByText(archivedMessage)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Expand' }));

    expect(screen.getByText(archivedMessage)).toBeInTheDocument();
    expect(outlineRequests()).toHaveLength(0);
  });

  it.each([
    [
      'another competency already has an association in the course',
      { conflictingCompetencyName: () => 'Other competency' },
      () => {},
    ],
    [
      'the user cannot edit the course',
      { canEditCourse: () => false },
      () => {},
    ],
    [
      'the course has no gradeable subsections',
      {},
      () => {
        axiosMock.onGet(outlineApiUrl).reply(
          200,
          buildOutlineIndex({
            sections: [
              {
                id: 'section-1',
                displayName: 'Section 1',
                children: [
                  { id: 'sub-1a', displayName: 'Subsection 1A', overrides: { graded: false } },
                ],
              },
            ],
          }),
        );
      },
    ],
    [
      'the outline cannot be loaded',
      {},
      () => {
        axiosMock.onGet(outlineApiUrl).reply(500);
      },
    ],
  ] as [string, MockCompetencyAssociationsOverrides, () => void][])(
    'shows only the archived message when the course is archived and %s',
    async (_label, overrides, stubOutline) => {
      stubOutline();
      const user = userEvent.setup();
      renderRow({ isCourseGroupArchived: () => true, ...overrides });

      await user.click(screen.getByRole('button', { name: 'Expand' }));

      expect(screen.getByText(archivedMessage)).toBeInTheDocument();
      expect(outlineRequests()).toHaveLength(0);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByText('Section 1')).not.toBeInTheDocument();
      expect(screen.queryByText(/no gradeable|could not|failed/i)).not.toBeInTheDocument();
    },
  );

  it('shows the spinner and no archived message while pending, even for an archived course', async () => {
    const user = userEvent.setup();
    renderRow({ status: 'pending', isCourseGroupArchived: () => true });

    await user.click(screen.getByRole('button', { name: 'Expand' }));

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText(archivedMessage)).not.toBeInTheDocument();
    expect(outlineRequests()).toHaveLength(0);
  });

  it('shows the outline with no subsection select button when the associations data failed to load', async () => {
    const user = userEvent.setup();
    renderRow({ status: 'error' });

    await user.click(screen.getByRole('button', { name: 'Expand' }));
    await screen.findByText('Section 1');
    await user.click(screen.getByRole('button', { name: 'Expand' }));

    expect(screen.getByText('Subsection 1A')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Subsection 1A/ })).not.toBeInTheDocument();
    expect(screen.queryByText(archivedMessage)).not.toBeInTheDocument();
  });

  describe('keyboard focus request for the archived message', () => {
    const isArchived = (courseId: string) => courseId === course.courseKey;
    const removalRequest = (courseKey: string | null) => ({
      kind: 'subsection' as const,
      objectId: 'sub-1a',
      courseKey,
    });

    it('focuses the message and consumes the request when it names this course', async () => {
      const user = userEvent.setup();
      const consumeKeyboardFocusRequest = jest.fn();
      renderRow({
        isCourseGroupArchived: isArchived,
        keyboardFocusRequest: removalRequest(course.courseKey),
        consumeKeyboardFocusRequest,
      });

      await user.click(screen.getByRole('button', { name: 'Expand' }));

      await waitFor(() => expect(screen.getByText(archivedMessage)).toHaveFocus());
      expect(consumeKeyboardFocusRequest).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['another course', 'course-v1:OrgX+CS999+2024'],
      ['no course', null],
    ])('leaves focus alone, and the request for %s in place', async (_label, courseKey) => {
      const user = userEvent.setup();
      const consumeKeyboardFocusRequest = jest.fn();
      renderRow({
        isCourseGroupArchived: isArchived,
        keyboardFocusRequest: removalRequest(courseKey),
        consumeKeyboardFocusRequest,
      });

      await user.click(screen.getByRole('button', { name: 'Expand' }));

      expect(screen.getByText(archivedMessage)).toBeInTheDocument();
      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.getByText(archivedMessage)).not.toHaveFocus();
      expect(consumeKeyboardFocusRequest).not.toHaveBeenCalled();
    });

    it('leaves the request in place on a collapsed row', () => {
      const consumeKeyboardFocusRequest = jest.fn();
      renderRow({
        isCourseGroupArchived: isArchived,
        keyboardFocusRequest: removalRequest(course.courseKey),
        consumeKeyboardFocusRequest,
      });

      expect(consumeKeyboardFocusRequest).not.toHaveBeenCalled();
    });
  });

  describe('while the associations data loads', () => {
    it('shows a spinner and requests no outline, then the archived message once ready and archived', async () => {
      const user = userEvent.setup();
      const { rerender } = renderRow({ status: 'pending' });

      await user.click(screen.getByRole('button', { name: 'Expand' }));

      expect(screen.getByText('Loading...')).toBeInTheDocument();
      expect(screen.queryByText(archivedMessage)).not.toBeInTheDocument();
      expect(outlineRequests()).toHaveLength(0);

      rerender(buildRow({ isCourseGroupArchived: () => true }));

      expect(screen.getByText(archivedMessage)).toBeInTheDocument();
      // The spinner's text: the archived message is a status too.
      expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    });

    it('keeps a mounted outline, with its expanded sections, while the data reloads', async () => {
      const user = userEvent.setup();
      const { rerender } = renderRow();

      await user.click(screen.getByRole('button', { name: 'Expand' }));
      await screen.findByText('Section 1');
      await user.click(screen.getByRole('button', { name: 'Expand' }));
      expect(screen.getByText('Subsection 1A')).toBeInTheDocument();
      expect(outlineRequests()).toHaveLength(1);

      rerender(buildRow({ status: 'pending' }));

      expect(screen.getByText('Section 1')).toBeInTheDocument();
      expect(screen.getByText('Subsection 1A')).toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();

      rerender(buildRow());

      expect(screen.getByText('Subsection 1A')).toBeInTheDocument();
      expect(outlineRequests()).toHaveLength(1);
    });

    it('shows the spinner again after collapsing and expanding while the data reloads', async () => {
      const user = userEvent.setup();
      const { rerender } = renderRow();

      await user.click(screen.getByRole('button', { name: 'Expand' }));
      await screen.findByText('Section 1');
      rerender(buildRow({ status: 'pending' }));
      await user.click(screen.getByRole('button', { name: 'Collapse' }));
      await user.click(screen.getByRole('button', { name: 'Expand' }));

      expect(screen.getByRole('status')).toBeInTheDocument();
      expect(screen.queryByText('Section 1')).not.toBeInTheDocument();
    });

    it('shows no spinner on a collapsed row', () => {
      renderRow({ status: 'pending' });

      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('mounts the outline once ready and not archived', async () => {
      const user = userEvent.setup();
      const { rerender } = renderRow({ status: 'pending' });

      await user.click(screen.getByRole('button', { name: 'Expand' }));
      expect(outlineRequests()).toHaveLength(0);

      rerender(buildRow());

      expect(await screen.findByText('Section 1')).toBeInTheDocument();
      expect(screen.queryByText(archivedMessage)).not.toBeInTheDocument();
      expect(outlineRequests()).toHaveLength(1);
    });
  });
});
