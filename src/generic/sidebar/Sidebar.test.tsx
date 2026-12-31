import { useState } from 'react';
import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  within,
} from '@src/testUtils';
import { userEvent } from '@testing-library/user-event';

import { useToggle, useWindowSize } from '@openedx/paragon';

import { Sidebar } from '.';

jest.mock('@openedx/paragon', () => ({
  ...jest.requireActual('@openedx/paragon'),
  useWindowSize: jest.fn(),
}));
const mockUseWindowSize = useWindowSize as jest.Mock;

const Component1 = () => <div>Component 1</div>;
const Component2 = () => <div>Component 2</div>;
const Icon1 = () => <div>Icon 1</div>;
const Icon2 = () => <div>Icon 2</div>;
const pages = {
  page1: {
    title: {
      id: 'page-1',
      defaultMessage: 'Page 1',
    },
    component: Component1,
    icon: Icon1,
  },
  page2: {
    title: {
      id: 'page-2',
      defaultMessage: 'Page 2',
    },
    component: Component2,
    icon: Icon2,
  },
};

const TestSidebar = () => {
  const [isOpen, , , toggle] = useToggle(true);
  const [pageKey, setPageKey] = useState<keyof typeof pages>('page1');

  return (
    <Sidebar
      pages={pages}
      currentPageKey={pageKey}
      setCurrentPageKey={setPageKey}
      isOpen={isOpen}
      toggle={toggle}
    />
  );
};

describe('<Sidebar>', () => {
  beforeEach(() => {
    initializeMocks();
    mockUseWindowSize.mockReturnValue({ width: undefined, height: undefined });
  });

  it('should render the sidebar', () => {
    render(<TestSidebar />);

    // Check the Page 1 content
    expect(screen.getByText('Component 1')).toBeInTheDocument();

    // Check the IconButtonToggle
    const sidebarToggle = screen.getByTestId('sidebar-toggle');
    expect(sidebarToggle).toBeInTheDocument();

    const page1Button = within(sidebarToggle).getByRole('button', { name: 'Page 1' });
    expect(page1Button).toBeInTheDocument();
    expect(page1Button).toHaveAttribute('aria-pressed', 'true');

    const page2Button = within(sidebarToggle).getByRole('button', { name: 'Page 2' });
    expect(page2Button).toBeInTheDocument();
    expect(page2Button).toHaveAttribute('aria-pressed', 'false');
  });

  it('should change pages using the icon button', async () => {
    render(<TestSidebar />);

    // Check the Page 1 content
    expect(screen.getByText('Component 1')).toBeInTheDocument();

    const page2Button = screen.getByRole('button', { name: 'Page 2' });
    await userEvent.click(page2Button);

    expect(page2Button).toHaveAttribute('aria-pressed', 'true');

    // Check the Page 2 content
    expect(screen.getByText('Component 2')).toBeInTheDocument();

    const page1Button = screen.getByRole('button', { name: 'Page 1' });
    expect(page1Button).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(page1Button);

    // Check the Page 1 content
    expect(screen.getByText('Component 1')).toBeInTheDocument();
  });

  it('should change pages using the dropdown button', async () => {
    render(<TestSidebar />);

    const sidebarDropdown = screen.getByTestId('sidebar-dropdown');
    expect(sidebarDropdown).toBeInTheDocument();

    // Check the Page 1 content
    expect(screen.getByText('Component 1')).toBeInTheDocument();

    // Click on the dropdown button
    await userEvent.click(within(sidebarDropdown).getByRole('button', { name: 'Page 1 Icon 1' }));

    // Select the Page 2 option
    const page2Button = within(sidebarDropdown).getByRole('button', { name: 'Icon 2 Page 2' });
    await userEvent.click(page2Button);

    // Check the Page 2 content
    expect(screen.getByText('Component 2')).toBeInTheDocument();

    // Click on the dropdown button again
    await userEvent.click(within(sidebarDropdown).getByRole('button', { name: 'Page 2 Icon 2' }));

    // Select the Page 1 option
    const page1Button = within(sidebarDropdown).getByRole('button', { name: 'Icon 1 Page 1' });
    await userEvent.click(page1Button);

    // Check the Page 1 content
    expect(screen.getByText('Component 1')).toBeInTheDocument();
  });

  it('should toggle the sidebar', async () => {
    render(<TestSidebar />);

    const sidebarToggle = screen.getByTestId('sidebar-toggle');
    expect(sidebarToggle).toBeInTheDocument();

    // Check the Page 1 content
    expect(screen.getByText('Component 1')).toBeInTheDocument();

    // Hide the sidebar
    const toggleButton = within(sidebarToggle).getByRole('button', { name: 'Toggle' });
    expect(toggleButton).toBeInTheDocument();
    await userEvent.click(toggleButton);

    // Check the Page 1 content is hidden
    expect(screen.queryByText('Component 1')).not.toBeInTheDocument();

    // Show the sidebar
    await userEvent.click(toggleButton);

    // Check the Page 1 content
    expect(screen.getByText('Component 1')).toBeInTheDocument();
  });

  it('page buttons use aria-pressed and never aria-selected', () => {
    render(<TestSidebar />);
    const sidebarToggle = screen.getByTestId('sidebar-toggle');
    const page1Button = within(sidebarToggle).getByRole('button', { name: 'Page 1' });
    const page2Button = within(sidebarToggle).getByRole('button', { name: 'Page 2' });
    expect(page1Button).toHaveAttribute('aria-pressed', 'true');
    expect(page2Button).toHaveAttribute('aria-pressed', 'false');
    expect(page1Button).not.toHaveAttribute('aria-selected');
    expect(page2Button).not.toHaveAttribute('aria-selected');
  });

  it('clicking the active page button when sidebar is open collapses the sidebar', async () => {
    render(<TestSidebar />);
    expect(screen.getByText('Component 1')).toBeInTheDocument();
    const page1Button = within(screen.getByTestId('sidebar-toggle')).getByRole('button', { name: 'Page 1' });
    await userEvent.click(page1Button);
    expect(screen.queryByText('Component 1')).not.toBeInTheDocument();
    expect(page1Button).toHaveAttribute('aria-pressed', 'false');
  });

  it('clicking a non-active page button switches page and opens the sidebar if collapsed', async () => {
    render(<TestSidebar />);
    // Collapse sidebar first
    await userEvent.click(within(screen.getByTestId('sidebar-toggle')).getByRole('button', { name: 'Toggle' }));
    expect(screen.queryByText('Component 1')).not.toBeInTheDocument();

    // Clicking Page 2 should open sidebar and switch to Page 2
    const page2Button = within(screen.getByTestId('sidebar-toggle')).getByRole('button', { name: 'Page 2' });
    await userEvent.click(page2Button);
    expect(screen.getByText('Component 2')).toBeInTheDocument();
    expect(page2Button).toHaveAttribute('aria-pressed', 'true');
  });

  it('should focus the rail buttons before the panel', async () => {
    render(<TestSidebar />);

    // The rail is displayed first at narrow widths, so it must also come first in tab order.
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveFocus();

    const panelToggle = screen.getByRole('button', { name: 'Page 1 Icon 1' });
    const railButton = screen.getByRole('button', { name: 'Page 1' });
    // eslint-disable-next-line no-bitwise
    expect(railButton.compareDocumentPosition(panelToggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('should leave room for the rail and the page content when dragged wide', () => {
    // 1150 - (74 rail + 440 min content + 48 gutters) = 588px. The generic 65% cap
    // alone (747.5px) pushes the rail off-screen at this width.
    mockUseWindowSize.mockReturnValue({ width: 1150, height: 800 });
    const { container } = render(<TestSidebar />);
    const handle = container.querySelector('.resizable-handle') as HTMLElement;
    const box = container.querySelector('.resizable') as HTMLElement;

    fireEvent.mouseDown(handle, { clientX: 1000 });
    fireEvent.mouseMove(document, { clientX: 0 }); // drag far left: grow as wide as allowed
    fireEvent.mouseUp(document);

    expect(box.style.width).toBe('588px');
  });
});
