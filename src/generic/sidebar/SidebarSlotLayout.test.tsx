import { useState } from 'react';
import { getLoggingService, Slot, WidgetOperationTypes } from '@openedx/frontend-base';
import { useToggle } from '@openedx/paragon';
import { userEvent } from '@testing-library/user-event';

import {
  addSlotOperations,
  initializeMocks,
  render,
  screen,
  within,
} from '@src/testUtils';

import { lazySidebarPage } from './lazySidebarPage';
import { sidebarPageOperations, type SidebarPageStatus } from './pages';
import { SidebarSlotLayout, SidebarSlotStateContext } from './SidebarSlotLayout';

const slotId = 'org.example.slot.sidebar';

const Icon = () => null;
const pageOne = {
  id: 'org.example.widget.one',
  component: () => <p>Page one</p>,
  options: { pageKey: 'one', icon: Icon, title: { id: 'one', defaultMessage: 'One' } },
};
const pageTwo = {
  id: 'org.example.widget.two',
  component: ({ courseId }: { courseId: string; }) => <p>Page two of {courseId}</p>,
  options: { pageKey: 'two', icon: Icon, title: { id: 'two', defaultMessage: 'Two' } },
};

const Host = ({ initialPageKey = 'one', pageStatus }: {
  initialPageKey?: string;
  pageStatus?: Record<string, SidebarPageStatus>;
}) => {
  const [currentPageKey, setCurrentPageKey] = useState(initialPageKey);
  const [isOpen, , , toggle] = useToggle(true);
  return (
    <SidebarSlotStateContext.Provider
      value={{
        currentPageKey,
        setCurrentPageKey,
        isOpen,
        toggle,
        pageStatus,
      }}
    >
      <Slot id={slotId} layout={SidebarSlotLayout} courseId="course-v1:a+b+c" />
    </SidebarSlotStateContext.Provider>
  );
};

const rail = () => within(screen.getByTestId('sidebar-toggle'));

describe('<SidebarSlotLayout>', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders nothing when the slot has no pages', () => {
    const { container } = render(<Host />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows a button for each page, in order, and the current page with the slot\'s props', async () => {
    addSlotOperations(sidebarPageOperations(slotId, [pageOne, pageTwo]));

    render(<Host />);

    expect(rail().getAllByRole('button').map((button) => button.getAttribute('aria-label') ?? button.textContent))
      .toEqual(['Toggle', 'One', 'Two']);
    expect(screen.getByText('Page one')).toBeInTheDocument();

    await userEvent.click(rail().getByRole('button', { name: 'Two' }));

    expect(screen.getByText('Page two of course-v1:a+b+c')).toBeInTheDocument();
    expect(screen.queryByText('Page one')).not.toBeInTheDocument();
  });

  it('leaves out widgets that are not pages', () => {
    addSlotOperations([
      ...sidebarPageOperations(slotId, [pageOne]),
      {
        slotId,
        id: 'org.example.widget.other',
        op: WidgetOperationTypes.APPEND,
        element: <p>Not a page</p>,
      },
    ]);

    render(<Host />);

    expect(rail().getAllByRole('button')).toHaveLength(2);
    expect(screen.queryByText('Not a page')).not.toBeInTheDocument();
  });

  it('adds, removes and changes pages by widget ID', async () => {
    addSlotOperations(sidebarPageOperations(slotId, [pageOne, pageTwo]));
    addSlotOperations([
      { slotId, op: WidgetOperationTypes.REMOVE, relatedId: pageTwo.id },
      {
        slotId,
        op: WidgetOperationTypes.OPTIONS,
        relatedId: pageOne.id,
        options: { title: { id: 'first', defaultMessage: 'First' } },
      },
      ...sidebarPageOperations(slotId, [{
        id: 'org.example.widget.three',
        component: () => <p>Page three</p>,
        options: { icon: Icon, title: { id: 'three', defaultMessage: 'Three' } },
      }]),
    ]);

    render(<Host />);

    expect(rail().queryByRole('button', { name: 'Two' })).not.toBeInTheDocument();
    expect(rail().getByRole('button', { name: 'First' })).toBeInTheDocument();

    // A page without a `pageKey` uses its widget's ID as its key.
    await userEvent.click(rail().getByRole('button', { name: 'Three' }));
    expect(screen.getByText('Page three')).toBeInTheDocument();
  });

  it('follows what the host says of its pages', () => {
    addSlotOperations(sidebarPageOperations(slotId, [pageOne, pageTwo]));

    render(<Host pageStatus={{ one: { hidden: true }, two: { disabled: true } }} />);

    expect(rail().queryByRole('button', { name: 'One' })).not.toBeInTheDocument();
    expect(rail().getByRole('button', { name: 'Two' })).toBeDisabled();
    // The current page is hidden: the first page shows instead.
    expect(screen.getByText('Page two of course-v1:a+b+c')).toBeInTheDocument();
  });

  it('shows the first page when the current one is unknown', () => {
    addSlotOperations(sidebarPageOperations(slotId, [pageOne, pageTwo]));

    render(<Host initialPageKey="nonexistent" />);

    expect(screen.getByText('Page one')).toBeInTheDocument();
  });

  describe('with a page that fails', () => {
    const Throws = () => {
      throw new Error('This page is broken');
    };

    beforeEach(() => {
      // React reports the error it catches.
      jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      jest.mocked(console.error).mockRestore();
    });

    const expectPageError = async () => {
      expect(await screen.findByText('This page could not be shown.')).toBeInTheDocument();
      expect(getLoggingService().logError).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/This page is broken|chunk/) }),
        expect.anything(),
      );
      // The rest of the sidebar, and the host page around it, still work.
      expect(rail().getByRole('button', { name: 'One' })).toBeInTheDocument();
      await userEvent.click(rail().getByRole('button', { name: 'One' }));
      expect(screen.getByText('Page one')).toBeInTheDocument();
    };

    it('shows the rest of the sidebar when a page of another app throws', async () => {
      addSlotOperations([
        ...sidebarPageOperations(slotId, [pageOne]),
        // Added by hand, as an app might, instead of with the helpers.
        { slotId, id: 'org.example.widget.broken', op: WidgetOperationTypes.APPEND, component: Throws },
        {
          slotId,
          op: WidgetOperationTypes.OPTIONS,
          relatedId: 'org.example.widget.broken',
          options: { pageKey: 'broken', icon: Icon, title: { id: 'broken', defaultMessage: 'Broken' } },
        },
      ]);

      render(<Host initialPageKey="broken" />);

      await expectPageError();
    });

    it('shows the rest of the sidebar when a page\'s code fails to load', async () => {
      const failedLoad = lazySidebarPage(() =>
        Promise.reject(new Error('Loading chunk 42 failed: This page is broken'))
      );
      addSlotOperations(sidebarPageOperations(slotId, [
        pageOne,
        { ...pageTwo, component: failedLoad },
      ]));

      render(<Host initialPageKey="two" />);

      await expectPageError();
    });
  });
});
