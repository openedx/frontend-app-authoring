import userEvent from '@testing-library/user-event';
import { initializeMocks, render, screen } from '@src/testUtils';
import { SidebarContent, SidebarSection } from '.';

const Icon1 = () => <div>Icon 1</div>;

describe('<SidebarContent>', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('should render the sidebar content', () => {
    render(
      <SidebarContent>
        <SidebarSection title="Section 1" icon={Icon1}>
          <div>Content 1</div>
        </SidebarSection>
        <SidebarSection title="Section 2">
          <div>Content 2</div>
        </SidebarSection>
      </SidebarContent>,
    );

    expect(screen.getByText('Section 1')).toBeInTheDocument();
    expect(screen.getByText('Icon 1')).toBeInTheDocument();
    expect(screen.getByText('Content 1')).toBeInTheDocument();

    expect(screen.getByText('Section 2')).toBeInTheDocument();
    expect(screen.getByText('Content 2')).toBeInTheDocument();
  });

  it('names the actions menu of a section after the section', async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();
    render(
      <SidebarContent>
        <SidebarSection title="Section 1" actions={[{ label: 'Action 1', onClick }]}>
          <div>Content 1</div>
        </SidebarSection>
        <SidebarSection title="Section 2">
          <div>Content 2</div>
        </SidebarSection>
      </SidebarContent>,
    );

    // Only the section with actions has a menu.
    const toggle = screen.getByRole('button');
    expect(toggle).toHaveAccessibleName('More actions for Section 1');

    await user.click(toggle);
    await user.click(await screen.findByText('Action 1'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
