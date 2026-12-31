import React from 'react';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { initializeMockApp } from '@edx/frontend-platform';
import { act, render, waitFor, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

import GradingScale from './GradingScale';
import GradingScaleHandle from './components/GradingScaleHandle';

const gradeCutoffs = { A: 0.9, B: 0.8, C: 0.7 };

const gradeLetters = ['A', 'B', 'C', 'D'];

const sortedGrades = [
  { current: 100, previous: 49 },
  { current: 49, previous: 41 },
  { current: 32, previous: 20 },
  { current: 20, previous: 0 },
];

const RootWrapper = () => (
  <IntlProvider locale="en" messages={{}}>
    <GradingScale
      gradeCutoffs={gradeCutoffs}
      gradeLetters={gradeLetters}
      sortedGrades={sortedGrades}
      resetDataRef={{ current: false }}
      showSavePrompt={jest.fn()}
      setShowSuccessAlert={jest.fn()}
      setGradingData={jest.fn()}
      setOverrideInternetConnectionAlert={jest.fn()}
      setEligibleGrade={jest.fn()}
    />
  </IntlProvider>
);

describe('<GradingScale />', () => {
  beforeEach(() => {
    initializeMockApp({
      authenticatedUser: {
        userId: 3,
        username: 'abc123',
        administrator: true,
        roles: [],
      },
    });
  });

  it('renders grading scale ticks', async () => {
    const { getAllByTestId } = render(<RootWrapper />);
    await waitFor(() => {
      const ticks = getAllByTestId('grading-scale-tick');
      expect(ticks).toHaveLength(11); // 0 to 100, inclusive, with step 10
    });
  });

  it('renders grading scale segments', async () => {
    const { getAllByTestId } = render(<RootWrapper />);
    await waitFor(() => {
      const segments = getAllByTestId('grading-scale-segment');
      expect(segments).toHaveLength(5);
    });
  });

  it('should add a new grading segment when "Add new grading segment" button is clicked', async () => {
    const { debug, getAllByTestId } = render(<RootWrapper />);
    await waitFor(() => {
      const addNewSegmentBtn = getAllByTestId('grading-scale-btn-add-segment');
      expect(addNewSegmentBtn[0]).toBeInTheDocument();
      fireEvent.click(addNewSegmentBtn[0]);
      const segments = getAllByTestId('grading-scale-segment');
      expect(segments).toHaveLength(6);
      debug(addNewSegmentBtn);
    });
  });

  it('should remove grading segment when "Remove" button is clicked', async () => {
    const { getAllByTestId } = render(<RootWrapper />);
    await waitFor(() => {
      const segments = getAllByTestId('grading-scale-segment');
      const removeSegmentBtn = getAllByTestId('grading-scale-btn-remove');
      fireEvent.click(removeSegmentBtn[1]);
      expect(segments).toHaveLength(5);
    });
  });

  it('should update segment input value', async () => {
    const { getAllByTestId } = render(<RootWrapper />);
    await waitFor(() => {
      const segmentInputs = getAllByTestId('grading-scale-segment-input');
      // The duplicate top segment (idx=0) no longer has an input (aria-hidden).
      // For sortedGrades with 4 items we expect 4 visible inputs.
      expect(segmentInputs).toHaveLength(4);
      const segmentInput = segmentInputs[0];
      fireEvent.change(segmentInput, { target: { value: 'Test' } });
      expect(segmentInput).toHaveValue('Test');
    });
  });

  it('should render GradingScale component with short grade cutoffs and sorted grades', async () => {
    const shortGradeCutoffs = { Pass: 0.9 };
    const shortSortedGrades = [
      { current: 100, previous: 49 },
      { current: 20, previous: 0 },
    ];
    const { getAllByTestId } = render(
      <IntlProvider locale="en" messages={{}}>
        <GradingScale
          gradeCutoffs={shortGradeCutoffs}
          gradeLetters={['A']}
          sortedGrades={shortSortedGrades}
          resetDataRef={{ current: false }}
          showSavePrompt={jest.fn()}
          setShowSuccessAlert={jest.fn()}
          setGradingData={jest.fn()}
          setOverrideInternetConnectionAlert={jest.fn()}
          setEligibleGrade={jest.fn()}
        />
      </IntlProvider>,
    );
    await waitFor(() => {
      const segmentInputs = getAllByTestId('grading-scale-segment-input');
      // idx=0 segment is hidden; visible inputs start at idx=1.
      // For a 2-segment short scale: idx=1 → getLettersOnShortScale(1,...) = letters[0] = 'A',
      // idx=2 → getLettersOnShortScale(2,...) = 'Fail'.
      expect(segmentInputs[0]).toHaveValue('A');
      expect(segmentInputs[1]).toHaveValue('Fail');
      fireEvent.change(segmentInputs[0], { target: { value: 'Test' } });
      expect(segmentInputs[0]).toHaveValue('Test');
    });
  });

  it('renders GradingScaleHandle with default isEditable=true when prop is omitted', () => {
    const gradingSegments = [
      { current: 90, previous: 0 },
      { current: 100, previous: 90 },
    ];
    const { container } = render(
      <GradingScaleHandle
        idx={0}
        value={90}
        gradingSegments={gradingSegments}
        getHandleProps={() => ({})}
        ariaLabel="Boundary between Pass and Fail"
      />,
    );
    expect(container.querySelector('.grading-scale-segment-btn-resize')).not.toBeDisabled();
  });

  it('should disable inputs and buttons when isEditable is false', async () => {
    const { getAllByTestId, queryAllByTestId } = render(
      <IntlProvider locale="en" messages={{}}>
        <GradingScale
          gradeCutoffs={gradeCutoffs}
          gradeLetters={gradeLetters}
          sortedGrades={sortedGrades}
          resetDataRef={{ current: false }}
          showSavePrompt={jest.fn()}
          setShowSuccessAlert={jest.fn()}
          setGradingData={jest.fn()}
          setOverrideInternetConnectionAlert={jest.fn()}
          setEligibleGrade={jest.fn()}
          isEditable={false}
        />
      </IntlProvider>,
    );
    await waitFor(() => {
      const segmentInputs = getAllByTestId('grading-scale-segment-input');
      segmentInputs.forEach((input) => expect(input).toBeDisabled());
      const removeButtons = queryAllByTestId('grading-scale-btn-remove');
      removeButtons.forEach((btn) => expect(btn).toBeDisabled());
    });
  });

  describe('accessibility', () => {
    const renderPassFail = () =>
      render(
        <IntlProvider locale="en" messages={{}}>
          <GradingScale
            gradeCutoffs={{ Pass: 0.5 }}
            gradeLetters={['Pass']}
            sortedGrades={[
              { current: 100, previous: 50 },
              { current: 50, previous: 0 },
            ]}
            resetDataRef={{ current: false }}
            showSavePrompt={jest.fn()}
            setShowSuccessAlert={jest.fn()}
            setGradingData={jest.fn()}
            setOverrideInternetConnectionAlert={jest.fn()}
            setEligibleGrade={jest.fn()}
          />
        </IntlProvider>,
      );

    it('names each grade range handle after the boundary it moves', async () => {
      render(<RootWrapper />);
      expect(await screen.findByRole('slider', { name: 'Boundary between A and B' })).toHaveAttribute(
        'aria-valuenow',
        '49',
      );
      expect(screen.getByRole('slider', { name: 'Boundary between B and C' })).toHaveAttribute('aria-valuenow', '32');
      expect(screen.getByRole('slider', { name: 'Boundary between C and F' })).toHaveAttribute('aria-valuenow', '20');
    });

    it('names the handle on the default Pass/Fail scale', async () => {
      renderPassFail();
      expect(await screen.findByRole('slider', { name: 'Boundary between Pass and Fail' })).toHaveAttribute(
        'aria-valuenow',
        '50',
      );
    });

    it('labels every grade name field', async () => {
      render(<RootWrapper />);
      const inputs = await screen.findAllByTestId('grading-scale-segment-input');
      expect(screen.getAllByLabelText('Grade name')).toHaveLength(inputs.length);
      inputs.forEach(input => expect(input).toHaveAccessibleName('Grade name'));
    });

    it('updates handle names when a grade is renamed', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);
      const gradeB = await screen.findByDisplayValue('B');
      await user.type(gradeB, 'Merit', { initialSelectionStart: 0, initialSelectionEnd: 1 });
      expect(gradeB).toHaveValue('Merit');
      expect(screen.getByRole('slider', { name: 'Boundary between A and Merit' })).toHaveAttribute(
        'aria-valuenow',
        '49',
      );
      expect(screen.getByRole('slider', { name: 'Boundary between Merit and C' })).toHaveAttribute(
        'aria-valuenow',
        '32',
      );
    });

    it('moves a handle with the left arrow key', async () => {
      render(<RootWrapper />);
      const handle = await screen.findByRole('slider', { name: 'Boundary between A and B' });
      act(() => {
        fireEvent.keyDown(handle, { keyCode: 37 });
      });
      expect(handle).toHaveAttribute('aria-valuenow', '48');
    });

    it('moves a handle with the right arrow key', async () => {
      render(<RootWrapper />);
      const handle = await screen.findByRole('slider', { name: 'Boundary between B and C' });
      act(() => {
        fireEvent.keyDown(handle, { keyCode: 39 });
      });
      expect(handle).toHaveAttribute('aria-valuenow', '33');
    });

    it('keeps focus on the handle after a key press (stable key)', async () => {
      const user = userEvent.setup();
      render(<RootWrapper />);
      const handle = await screen.findByRole('slider', { name: 'Boundary between A and B' });
      handle.focus();
      // Fire via fireEvent so the React state flushes synchronously; the focus
      // assertion checks that the element was not remounted (key=value would remount it).
      act(() => {
        fireEvent.keyDown(handle, { keyCode: 37 });
      });
      expect(document.activeElement).toBe(handle);
    });

    it('clamps the handle to its lower neighbour with the Home key', async () => {
      render(<RootWrapper />);
      // Handle at B/C boundary (value=32). Home would jump to 0 but is clamped
      // to the next lower handle (C/F at 20). updateGradingSegments then
      // applies the 1-unit gap, so the settled value will be 21.
      const handle = await screen.findByRole('slider', { name: 'Boundary between B and C' });
      act(() => {
        fireEvent.keyDown(handle, { keyCode: 36 });
      });
      // Clamped to 20 (lower neighbour), gap applied → 21
      expect(handle).toHaveAttribute('aria-valuenow', '21');
    });

    it('clamps the handle to its upper neighbour with the End key', async () => {
      render(<RootWrapper />);
      // Handle at C/F boundary (value=20). End would jump to 100 but is clamped
      // to the next upper handle (B/C at 32). Gap applied → 31.
      const handle = await screen.findByRole('slider', { name: 'Boundary between C and F' });
      act(() => {
        fireEvent.keyDown(handle, { keyCode: 35 });
      });
      // Clamped to 32 (upper neighbour), gap applied → 31
      expect(handle).toHaveAttribute('aria-valuenow', '31');
    });

    it('hides the duplicate top segment from assistive technology', async () => {
      render(<RootWrapper />);
      await screen.findAllByTestId('grading-scale-segment');
      // The first rendered segment (idx=0, class segment--1) must be hidden from AT.
      const hiddenSegment = document.querySelector('.segment--1');
      expect(hiddenSegment).toHaveAttribute('aria-hidden', 'true');
    });

    it('connects each range number to its grade name input via aria-describedby', async () => {
      render(<RootWrapper />);
      const inputs = await screen.findAllByTestId('grading-scale-segment-input');
      const spans = await screen.findAllByTestId('grading-scale-segment-number');
      // Each visible input should reference a range span that is in the DOM.
      inputs.forEach((input, i) => {
        const id = input.getAttribute('aria-describedby');
        expect(id).toBeTruthy();
        expect(document.getElementById(id)).toBe(spans[i]);
      });
    });
  });

  describe('axe accessibility audit', () => {
    it('has no axe violations on the default 4-grade scale', async () => {
      const { container } = render(<RootWrapper />);
      // Wait for the component to fully render
      await screen.findByRole('slider', { name: 'Boundary between A and B' });
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('has no axe violations on the Pass/Fail (2-grade) scale', async () => {
      const { container } = render(
        <IntlProvider locale="en" messages={{}}>
          <GradingScale
            gradeCutoffs={{ Pass: 0.5 }}
            gradeLetters={['Pass']}
            sortedGrades={[
              { current: 100, previous: 50 },
              { current: 50, previous: 0 },
            ]}
            resetDataRef={{ current: false }}
            showSavePrompt={jest.fn()}
            setShowSuccessAlert={jest.fn()}
            setGradingData={jest.fn()}
            setOverrideInternetConnectionAlert={jest.fn()}
            setEligibleGrade={jest.fn()}
          />
        </IntlProvider>,
      );
      await screen.findByRole('slider', { name: 'Boundary between Pass and Fail' });
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('has no axe violations when isEditable is false', async () => {
      const { container } = render(
        <IntlProvider locale="en" messages={{}}>
          <GradingScale
            gradeCutoffs={gradeCutoffs}
            gradeLetters={gradeLetters}
            sortedGrades={sortedGrades}
            resetDataRef={{ current: false }}
            showSavePrompt={jest.fn()}
            setShowSuccessAlert={jest.fn()}
            setGradingData={jest.fn()}
            setOverrideInternetConnectionAlert={jest.fn()}
            setEligibleGrade={jest.fn()}
            isEditable={false}
          />
        </IntlProvider>,
      );
      await screen.findAllByTestId('grading-scale-segment-input');
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  it('should render GradingScale component with more than 5 grades', async () => {
    const { getAllByTestId } = render(
      <IntlProvider locale="en" messages={{}}>
        <GradingScale
          gradeCutoffs={gradeCutoffs}
          gradeLetters={gradeLetters}
          sortedGrades={sortedGrades}
          resetDataRef={{ current: false }}
          showSavePrompt={jest.fn()}
          setShowSuccessAlert={jest.fn()}
          setGradingData={jest.fn()}
          setOverrideInternetConnectionAlert={jest.fn()}
          setEligibleGrade={jest.fn()}
          defaultGradeDesignations={['A', 'B', 'C', 'D', 'E']}
        />
      </IntlProvider>,
    );
    await waitFor(() => {
      const addNewSegmentBtn = getAllByTestId('grading-scale-btn-add-segment');
      expect(addNewSegmentBtn[0]).toBeInTheDocument();
      fireEvent.click(addNewSegmentBtn[0]);
      const segments = getAllByTestId('grading-scale-segment-number');
      // Calculation is based on 100/6 i.e A, B, C, D, E, F which comes to 16.666666666666657
      // Note: idx=0 segment is hidden (no segment-number), so visible numbers start at index 0
      // of the queryAll result which corresponds to the next rendered segment.
      expect(segments[0].textContent).toEqual('83.33333333333333 - 100');
      expect(segments[5].textContent).toEqual('0 - 15.666666666666657');
    });
  });
});
