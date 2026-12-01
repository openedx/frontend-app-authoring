import { initializeMocks, render, screen, userEvent } from '@src/testUtils';
import CriterionChip from './CriterionChip';

describe('<CriterionChip />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders the given display name', () => {
    render(<CriterionChip displayName="Subsection 1" courseName="Course A" />);
    expect(screen.getByText('Subsection 1')).toBeInTheDocument();
  });

  it('renders no remove button without onRemove', () => {
    render(<CriterionChip displayName="Subsection 1" courseName="Course A" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText(/Remove the association with/)).not.toBeInTheDocument();
    expect(document.querySelector('svg')).toBeNull();
  });

  it('calls onRemove from the remove button, which is named after the subsection', async () => {
    const user = userEvent.setup();
    const onRemove = jest.fn();
    render(<CriterionChip displayName="Subsection 1" courseName="Course A" onRemove={onRemove} />);

    await user.click(screen.getByRole('button', { name: 'Remove the association with Subsection 1' }));

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  describe('when unavailable', () => {
    const renderUnavailable = () =>
      render(<CriterionChip displayName="Content unavailable" unavailable courseName="Course A" />);

    it('shows the visible label and a warning icon', () => {
      const { container } = renderUnavailable();
      expect(screen.getByText('Content unavailable')).toBeInTheDocument();
      expect(container.querySelector('svg')).toBeInTheDocument();
    });

    it('carries the unavailable modifier class', () => {
      const { container } = renderUnavailable();
      expect(container.querySelector('.criterion-chip')).toHaveClass('criterion-chip--unavailable');
    });

    it('exposes the course name to assistive tech through sr-only text', () => {
      renderUnavailable();
      expect(screen.getByText('Content unavailable in Course A')).toHaveClass('sr-only');
      expect(screen.getByText('Content unavailable')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  it('shows no warning icon, modifier class or sr-only text for a resolved chip', () => {
    const { container } = render(<CriterionChip displayName="Subsection 1" courseName="Course A" />);
    expect(container.querySelector('svg')).not.toBeInTheDocument();
    expect(container.querySelector('.criterion-chip')).not.toHaveClass('criterion-chip--unavailable');
    expect(screen.queryByText(/Content unavailable/)).not.toBeInTheDocument();
  });
});
