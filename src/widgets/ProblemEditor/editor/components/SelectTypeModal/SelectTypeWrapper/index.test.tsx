import React from 'react';
import {
  screen,
  fireEvent,
  initializeMocks,
} from '@src/testUtils';
import { useBlockTitle } from '@src/editors/data/apiHooks';
import { ProblemTypeKeys, ProblemTypes } from '@src/editors/data/constants/problem';
import { renderWithProblemState } from '../../../problemEditorTestUtils';
import SelectTypeWrapper from './index';
import * as hooks from '../hooks';

const BlockTitle = () => <div>title={useBlockTitle()}</div>;

describe('SelectTypeWrapper', () => {
  const mockOnCancel = jest.fn();

  beforeEach(() => {
    initializeMocks();
  });

  it('renders component with provided content', () => {
    renderWithProblemState(
      <SelectTypeWrapper selected="foo" onCancel={mockOnCancel}>
        <div>Child Content</div>
      </SelectTypeWrapper>,
    );
    expect(screen.getByText('Child Content')).toBeInTheDocument();
  });

  it('calls onCancel when close button is clicked', () => {
    renderWithProblemState(
      <SelectTypeWrapper selected="foo" onCancel={mockOnCancel}>
        <div />
      </SelectTypeWrapper>,
    );
    fireEvent.click(screen.getByLabelText('Exit the editor'));
    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('calls onCancel when cancel button is clicked', () => {
    renderWithProblemState(
      <SelectTypeWrapper selected="foo" onCancel={mockOnCancel}>
        <div />
      </SelectTypeWrapper>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('calls hooks.onSelect with correct args when select button is clicked', () => {
    const onSelectMock = jest.fn();
    jest.spyOn(hooks, 'onSelect').mockImplementation(onSelectMock);

    renderWithProblemState(
      <SelectTypeWrapper selected="foo" onCancel={mockOnCancel}>
        <div />
      </SelectTypeWrapper>,
      { problemState: { defaultSettings: { maxAttempts: 2 } } },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    expect(hooks.onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        selected: 'foo',
        updateField: expect.any(Function),
        setBlockTitle: expect.any(Function),
        defaultSettings: { maxAttempts: 2 },
      }),
    );
    expect(onSelectMock).toHaveBeenCalled();
    jest.mocked(hooks.onSelect).mockRestore();
  });

  it('applies the selected type to the problem and sets the block title', () => {
    const { getProblemState } = renderWithProblemState(
      <>
        <SelectTypeWrapper selected={ProblemTypeKeys.NUMERIC} onCancel={mockOnCancel}>
          <div />
        </SelectTypeWrapper>
        <BlockTitle />
      </>,
    );
    expect(getProblemState().problemType).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Select' }));
    expect(getProblemState().problemType).toEqual(ProblemTypeKeys.NUMERIC);
    expect(getProblemState().rawMarkdown).toEqual(ProblemTypes[ProblemTypeKeys.NUMERIC].markdownTemplate);
    expect(screen.getByText(`title=${ProblemTypes[ProblemTypeKeys.NUMERIC].title}`)).toBeInTheDocument();
  });

  it('disables select button when selected is empty', () => {
    renderWithProblemState(
      <SelectTypeWrapper selected="" onCancel={mockOnCancel}>
        <div />
      </SelectTypeWrapper>,
    );
    const selectBtn = screen.getByRole('button', { name: 'Select' });
    expect(selectBtn).toBeDisabled();
  });

  it('enables select button when selected is not empty', () => {
    renderWithProblemState(
      <SelectTypeWrapper selected="bar" onCancel={mockOnCancel}>
        <div />
      </SelectTypeWrapper>,
    );
    const selectBtn = screen.getByRole('button', { name: 'Select' });
    expect(selectBtn).not.toBeDisabled();
  });
});
