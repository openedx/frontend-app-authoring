import {
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';
import { mockScrollIntoView, MockCompetencyAssociationsProvider, criterion, gteRule } from '../__mocks__';
import type { MockCompetencyAssociationsOverrides } from '../__mocks__';
import { RemovalTargetKind } from '@src/taxonomy/competency-management/constants';
import RuleBox from './RuleBox';

const criteria = [criterion(1, 'block-a', 10)];
const rule = { ruleType: 'grade', rulePayload: gteRule };

const renderRuleBox = (
  contextOverrides: MockCompetencyAssociationsOverrides = {},
  props: Partial<React.ComponentProps<typeof RuleBox>> = {},
) => (
  render(
    <MockCompetencyAssociationsProvider value={contextOverrides}>
      <RuleBox
        groupId={10}
        ruleKey="grade:gte:0.7:percent"
        rule={rule}
        criteria={criteria}
        subsectionNamesByUsageKey={{ 'block-a': 'Subsection A' }}
        position={1}
        courseName="Demo Course"
        {...props}
      />
    </MockCompetencyAssociationsProvider>,
  )
);

const scoreSettingsButton = () => screen.getByRole('button', { name: 'With a score of 70% or higher' });

const openPopoverAndType = async (user: ReturnType<typeof userEvent.setup>, score: string) => {
  await user.click(scoreSettingsButton());
  const input = screen.getByRole('textbox');
  await user.clear(input);
  await user.type(input, score);
  return input;
};

const saveInPopover = (user: ReturnType<typeof userEvent.setup>) => (
  user.click(screen.getByRole('button', { name: 'Save' }))
);

const chooseOperator = async (user: ReturnType<typeof userEvent.setup>, current: string, item: string) => {
  await user.click(screen.getByRole('button', { name: current }));
  await user.click(screen.getByRole('button', { name: item }));
};

const typeIntoOpenPopover = async (user: ReturnType<typeof userEvent.setup>, score: string) => {
  const input = screen.getByRole('textbox');
  await user.clear(input);
  await user.type(input, score);
};

const confirmationDialog = () => screen.getByRole('dialog', { name: /^Change this rule to/ });

describe('<RuleBox /> editing', () => {
  mockScrollIntoView();
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    initializeMocks();
    user = userEvent.setup();
  });

  it('renders the score as plain text, not a score settings button, when canEdit is omitted', () => {
    renderRuleBox();

    expect(screen.getByRole('button', { name: 'With a score of 70% or higher' })).not.toHaveAttribute('aria-haspopup');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  describe('score confirmation on a saved rule box', () => {
    it.each([
      ['Save is clicked in the score popover', () => saveInPopover(user)],
      ['Enter is pressed in the input', () => user.keyboard('{Enter}')],
    ])('shows the confirmation and saves nothing when %s', async (_name, submit) => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await openPopoverAndType(user, '85');
      await submit();

      const dialog = confirmationDialog();
      expect(within(dialog).getByText('Change this rule to 85% or higher?')).toBeInTheDocument();
      expect(within(dialog).getByText('1 content item')).toHaveClass('font-weight-bold');
      expect(within(dialog).getByText('Competency')).toHaveClass('font-weight-bold');
      expect(dialog).toHaveTextContent('The new score applies to the 1 content item in this rule.');
      expect(dialog).toHaveTextContent(
        'This only affects future evaluations of Competency. '
          + 'Learners already evaluated against 70% or higher keep the status they have.',
      );
      expect(updateRuleScore).not.toHaveBeenCalled();
    });

    it('names the new operator in the dialog title and lets only the new score through', async () => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await user.click(scoreSettingsButton());
      await chooseOperator(user, 'Comparison, or higher', '<= or lower');
      await typeIntoOpenPopover(user, '90');
      await saveInPopover(user);

      const dialog = confirmationDialog();
      expect(within(dialog).getByText('Change this rule to 90% or lower?')).toBeInTheDocument();
      expect(dialog).toHaveTextContent('Learners already evaluated against 70% or higher keep the status they have.');
      expect(updateRuleScore).not.toHaveBeenCalled();

      await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

      expect(updateRuleScore).toHaveBeenCalledWith(10, [1], { op: 'lte', value: 0.9, scale: 'percent' });
    });

    it('confirms an operator change alone', async () => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await user.click(scoreSettingsButton());
      await chooseOperator(user, 'Comparison, or higher', '<= or lower');
      await saveInPopover(user);

      expect(within(confirmationDialog()).getByText('Change this rule to 70% or lower?')).toBeInTheDocument();
      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Save changes' }));
      expect(updateRuleScore).toHaveBeenCalledWith(10, [1], { op: 'lte', value: 0.7, scale: 'percent' });
    });

    it('closes the dialog and the popover once confirmed', async () => {
      renderRuleBox({}, { canEdit: true });

      await openPopoverAndType(user, '85');
      await saveInPopover(user);
      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Save changes' }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('closes the popover while the confirmation is open', async () => {
      renderRuleBox({}, { canEdit: true });

      await openPopoverAndType(user, '85');
      await saveInPopover(user);

      expect(screen.getAllByRole('dialog')).toHaveLength(1);
      expect(screen.queryByText('Competency Completion Rule')).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox', { hidden: true })).not.toBeInTheDocument();
    });

    it('moves focus into the confirmation', async () => {
      renderRuleBox({}, { canEdit: true });

      await openPopoverAndType(user, '85');
      await saveInPopover(user);

      expect(confirmationDialog()).toContainElement(document.activeElement as HTMLElement);
    });

    it.each([
      ['cancelled', () => user.click(within(confirmationDialog()).getByRole('button', { name: 'Cancel' }))],
      ['dismissed with Escape', () => user.keyboard('{Escape}')],
    ])(
      'reopens the popover with the unsaved operator and percentage, focused on the input, when the dialog is %s',
      async (_name, dismiss) => {
        const updateRuleScore = jest.fn().mockResolvedValue(undefined);
        renderRuleBox({ updateRuleScore }, { canEdit: true });

        await user.click(scoreSettingsButton());
        await chooseOperator(user, 'Comparison, or higher', '<= or lower');
        await typeIntoOpenPopover(user, '85');
        await saveInPopover(user);
        await dismiss();

        await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('85'));
        expect(screen.getByRole('textbox')).toHaveFocus();
        expect(screen.getByRole('dialog', { name: 'Competency Completion Rule' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Comparison, or lower' })).toHaveTextContent('<=');
        expect(screen.queryByText(/^Change this rule to/)).not.toBeInTheDocument();
        expect(updateRuleScore).not.toHaveBeenCalled();
      },
    );

    it('returns focus to the score settings button when the popover reopened with the draft is dismissed', async () => {
      renderRuleBox({}, { canEdit: true });

      await openPopoverAndType(user, '85');
      await saveInPopover(user);
      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('85'));
      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(scoreSettingsButton()).toHaveFocus();
    });

    it('can confirm the draft after cancelling the dialog and saving again', async () => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await openPopoverAndType(user, '85');
      await saveInPopover(user);
      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Cancel' }));
      await saveInPopover(user);
      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Save changes' }));

      expect(updateRuleScore).toHaveBeenCalledTimes(1);
      expect(updateRuleScore).toHaveBeenCalledWith(10, [1], { op: 'gte', value: 0.85, scale: 'percent' });
    });

    it('shows the failure, keeps the dialog open and allows a retry when the save is rejected', async () => {
      const updateRuleScore = jest.fn()
        .mockRejectedValueOnce(new Error('boom'))
        .mockResolvedValueOnce(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await openPopoverAndType(user, '85');
      await saveInPopover(user);
      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByText('Couldn\'t save this change')).toBeInTheDocument();
      expect(screen.getByText('The rule is still 70% or higher. Try again, or cancel to keep editing.'))
        .toBeInTheDocument();
      expect(confirmationDialog()).toBeInTheDocument();

      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Save changes' }));

      expect(updateRuleScore).toHaveBeenCalledTimes(2);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('returns to the popover holding the draft when the dialog is cancelled after a failed save', async () => {
      const updateRuleScore = jest.fn().mockRejectedValue(new Error('boom'));
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await openPopoverAndType(user, '85');
      await saveInPopover(user);
      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Save changes' }));
      await screen.findByText('Couldn\'t save this change');
      await user.click(within(confirmationDialog()).getByRole('button', { name: 'Cancel' }));

      await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('85'));
    });

    it('blocks Save with the range message and opens no dialog for a value above 100', async () => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await openPopoverAndType(user, '150');
      await saveInPopover(user);

      expect(screen.getByText('Enter a whole number from 0 to 100.')).toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Competency Completion Rule' })).toBeInTheDocument();
      expect(screen.queryByText(/^Change this rule to/)).not.toBeInTheDocument();
      expect(updateRuleScore).not.toHaveBeenCalled();
    });

    it('blocks Save and shows the message when getInlineValidationMessage flags a duplicate', async () => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      const getInlineValidationMessage = jest.fn().mockReturnValue(
        'Another rule box in this group already uses this score.',
      );
      renderRuleBox({ updateRuleScore }, { canEdit: true, getInlineValidationMessage });

      await openPopoverAndType(user, '85');
      await saveInPopover(user);

      expect(getInlineValidationMessage).toHaveBeenCalledWith({ op: 'gte', value: 0.85, scale: 'percent' });
      expect(screen.queryByText(/^Change this rule to/)).not.toBeInTheDocument();
      expect(updateRuleScore).not.toHaveBeenCalled();
      expect(screen.getByText('Another rule box in this group already uses this score.')).toBeInTheDocument();
    });

    it.each([
      ['Save', () => user.click(screen.getByRole('button', { name: 'Save' }))],
      ['Enter', () => user.keyboard('{Enter}')],
      ['Enter after retyping the same percent', async () => {
        await typeIntoOpenPopover(user, '70');
        await user.keyboard('{Enter}');
      }],
    ])('closes the popover without a dialog when %s finds nothing changed', async (_name, submit) => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await user.click(scoreSettingsButton());
      await submit();

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(updateRuleScore).not.toHaveBeenCalled();
    });

    it.each([
      ['the Cancel button', () => user.click(screen.getByRole('button', { name: 'Cancel' }))],
      ['Escape', () => user.keyboard('{Escape}')],
      ['a click outside the popover', () => user.click(document.body)],
    ])('discards the edit, opens no dialog and saves nothing on %s', async (_name, dismiss) => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await openPopoverAndType(user, '85');
      await dismiss();

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(updateRuleScore).not.toHaveBeenCalled();

      await user.click(scoreSettingsButton());
      expect(screen.getByRole('textbox')).toHaveValue('70');
    });

    it('discards an operator change on a click outside the popover', async () => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderRuleBox({ updateRuleScore }, { canEdit: true });

      await user.click(scoreSettingsButton());
      await chooseOperator(user, 'Comparison, or higher', '<= or lower');
      await user.click(document.body);

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(updateRuleScore).not.toHaveBeenCalled();
      await user.click(scoreSettingsButton());
      expect(screen.getByRole('button', { name: 'Comparison, or higher' })).toBeInTheDocument();
    });
  });

  describe('placeholder rule box', () => {
    const placeholderProps = { canEdit: true, groupId: null, ruleKey: null, criteria: [] };

    it.each([
      ['Enter', () => user.keyboard('{Enter}')],
      ['the Save button', () => user.click(screen.getByRole('button', { name: 'Save' }))],
      ['a click outside the popover', () => user.click(document.body)],
    ])('commits the score without a confirmation on %s', async (_name, submit) => {
      const setPlaceholderRulePayload = jest.fn();
      const updateRuleScore = jest.fn();
      renderRuleBox({ setPlaceholderRulePayload, updateRuleScore }, placeholderProps);

      await openPopoverAndType(user, '85');
      await submit();

      expect(setPlaceholderRulePayload).toHaveBeenCalledWith({ op: 'gte', value: 0.85, scale: 'percent' });
      expect(updateRuleScore).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('commits an operator change without a confirmation', async () => {
      const setPlaceholderRulePayload = jest.fn();
      renderRuleBox({ setPlaceholderRulePayload }, placeholderProps);

      await user.click(scoreSettingsButton());
      await chooseOperator(user, 'Comparison, or higher', '<= or lower');
      await saveInPopover(user);

      expect(setPlaceholderRulePayload).toHaveBeenCalledWith({ op: 'lte', value: 0.7, scale: 'percent' });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it.each([
      ['the Cancel button', () => user.click(screen.getByRole('button', { name: 'Cancel' }))],
      ['Escape', () => user.keyboard('{Escape}')],
    ])('reverts the edit and closes without committing on %s', async (_name, dismiss) => {
      const setPlaceholderRulePayload = jest.fn();
      renderRuleBox({ setPlaceholderRulePayload }, placeholderProps);

      await openPopoverAndType(user, '85');
      await dismiss();

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(setPlaceholderRulePayload).not.toHaveBeenCalled();
      await user.click(scoreSettingsButton());
      expect(screen.getByRole('textbox')).toHaveValue('70');
    });
  });

  it('reports whether the score settings button\'s popover is expanded, and names the popover as a dialog', async () => {
    renderRuleBox({}, { canEdit: true });

    const button = scoreSettingsButton();
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: 'Competency Completion Rule' })).toBeInTheDocument();
  });

  it('focuses its score settings button and consumes the request when a keyboard focus request names it', () => {
    const consumeKeyboardFocusRequest = jest.fn();
    renderRuleBox(
      {
        keyboardFocusRequest: { kind: 'ruleBox', groupId: 10, ruleKey: 'grade:gte:0.7:percent' },
        consumeKeyboardFocusRequest,
      },
      { canEdit: true },
    );

    expect(scoreSettingsButton()).toHaveFocus();
    expect(consumeKeyboardFocusRequest).toHaveBeenCalledTimes(1);
  });

  it('keeps a keyboard focus request unconsumed while its confirmation is open, then focuses the score settings button', async () => {
    let resolveSave!: () => void;
    const updateRuleScore = jest.fn().mockReturnValue(
      new Promise<void>((resolve) => {
        resolveSave = resolve;
      }),
    );
    const consumeKeyboardFocusRequest = jest.fn();
    const ui = (contextOverrides: MockCompetencyAssociationsOverrides) => (
      <MockCompetencyAssociationsProvider value={contextOverrides}>
        <RuleBox
          groupId={10}
          ruleKey="grade:gte:0.7:percent"
          rule={rule}
          criteria={criteria}
          subsectionNamesByUsageKey={{ 'block-a': 'Subsection A' }}
          position={1}
          courseName="Demo Course"
          canEdit
        />
      </MockCompetencyAssociationsProvider>
    );
    const { rerender } = render(ui({ updateRuleScore, consumeKeyboardFocusRequest }));
    await openPopoverAndType(user, '85');
    await saveInPopover(user);
    await user.click(within(confirmationDialog()).getByRole('button', { name: 'Save changes' }));

    rerender(ui({
      updateRuleScore,
      consumeKeyboardFocusRequest,
      keyboardFocusRequest: { kind: 'ruleBox', groupId: 10, ruleKey: 'grade:gte:0.7:percent' },
    }));

    expect(confirmationDialog()).toBeInTheDocument();
    expect(consumeKeyboardFocusRequest).not.toHaveBeenCalled();

    resolveSave();

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(consumeKeyboardFocusRequest).toHaveBeenCalledTimes(1));
    expect(scoreSettingsButton()).toHaveFocus();
  });

  it('ignores a keyboard focus request with the same rule key in another group', () => {
    const consumeKeyboardFocusRequest = jest.fn();
    renderRuleBox(
      {
        keyboardFocusRequest: { kind: 'ruleBox', groupId: 11, ruleKey: 'grade:gte:0.7:percent' },
        consumeKeyboardFocusRequest,
      },
      { canEdit: true },
    );

    expect(scoreSettingsButton()).not.toHaveFocus();
    expect(consumeKeyboardFocusRequest).not.toHaveBeenCalled();
  });

  it('ignores a keyboard focus request that names another rule box', () => {
    const consumeKeyboardFocusRequest = jest.fn();
    renderRuleBox(
      {
        keyboardFocusRequest: { kind: 'ruleBox', groupId: 10, ruleKey: 'grade:gte:0.9:percent' },
        consumeKeyboardFocusRequest,
      },
      { canEdit: true },
    );

    expect(scoreSettingsButton()).not.toHaveFocus();
    expect(consumeKeyboardFocusRequest).not.toHaveBeenCalled();
  });

  it('selects the rule box when its select button is clicked, not when the score settings button is', async () => {
    const selectRuleBox = jest.fn();
    renderRuleBox({ selectRuleBox }, { canEdit: true });

    await user.click(scoreSettingsButton());
    expect(selectRuleBox).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'Select this rule' }));
    expect(selectRuleBox).toHaveBeenCalledWith(10, 'grade:gte:0.7:percent');
  });

  it('shows each chip\'s remove button only when the author can edit', () => {
    const { unmount } = renderRuleBox({}, { canEdit: true });
    expect(screen.getByRole('button', { name: 'Remove the association with Subsection A' })).toBeInTheDocument();
    unmount();

    renderRuleBox({}, { canEdit: false });
    expect(screen.queryByRole('button', { name: 'Remove the association with Subsection A' })).not.toBeInTheDocument();
  });

  it('requests the chip\'s removal without selecting the rule box when its remove button is clicked', async () => {
    const selectRuleBox = jest.fn();
    const requestRemoval = jest.fn();
    renderRuleBox({ selectRuleBox, requestRemoval }, { canEdit: true });

    // The remove button sits inside the rule box's clickable area.
    await user.click(screen.getByRole('button', { name: 'Remove the association with Subsection A' }));

    expect(requestRemoval).toHaveBeenCalledWith({
      kind: RemovalTargetKind.Association,
      criterionId: 1,
      returnFocusTo: 'group',
    });
    expect(selectRuleBox).not.toHaveBeenCalled();
  });

  describe('rule box menu', () => {
    const saved70PercentRuleBoxMenuName = 'More actions for the rule with a score of 70% or higher in rule group 1 in '
      + 'Demo Course';
    const placeholderMenuName = 'More actions for the new rule';

    it('shows a menu button named after the box\'s score only when the author can edit', () => {
      const { unmount } = renderRuleBox({}, { canEdit: true });
      expect(screen.getByRole('button', { name: saved70PercentRuleBoxMenuName })).toBeInTheDocument();
      unmount();

      renderRuleBox({}, { canEdit: false });
      expect(screen.queryByRole('button', { name: saved70PercentRuleBoxMenuName })).not.toBeInTheDocument();
    });

    it('requests its own removal, without focusing the box, when Remove rule is chosen', async () => {
      const requestRemoval = jest.fn();
      const discardPlaceholderRuleBox = jest.fn();
      const selectRuleBox = jest.fn();
      renderRuleBox(
        { requestRemoval, discardPlaceholderRuleBox, selectRuleBox },
        { canEdit: true, criteria: [...criteria, criterion(2, 'block-b', 10)] },
      );

      await user.click(screen.getByRole('button', { name: saved70PercentRuleBoxMenuName }));
      await user.click(screen.getByRole('button', { name: 'Remove rule' }));

      expect(requestRemoval).toHaveBeenCalledTimes(1);
      expect(requestRemoval).toHaveBeenCalledWith({
        kind: RemovalTargetKind.RuleBox,
        groupId: 10,
        criterionIds: [1, 2],
      });
      expect(discardPlaceholderRuleBox).not.toHaveBeenCalled();
      expect(selectRuleBox).not.toHaveBeenCalled();
    });

    it.each([
      ['a delete', { isDeletingGroupOrRuleBoxOrCriterion: true }],
      ['a create', { isAssociating: true }],
    ])('disables the menu button while %s is in flight', (_name, overrides) => {
      renderRuleBox(overrides, { canEdit: true });

      expect(screen.getByRole('button', { name: saved70PercentRuleBoxMenuName })).toBeDisabled();
    });

    it('lets the placeholder rule box in a saved group discard itself without requesting a removal', async () => {
      const requestRemoval = jest.fn();
      const discardPlaceholderRuleBox = jest.fn();
      renderRuleBox(
        { requestRemoval, discardPlaceholderRuleBox },
        { canEdit: true, ruleKey: null, criteria: [] },
      );

      await user.click(screen.getByRole('button', { name: placeholderMenuName }));
      await user.click(screen.getByRole('button', { name: 'Remove rule' }));

      expect(discardPlaceholderRuleBox).toHaveBeenCalledTimes(1);
      expect(requestRemoval).not.toHaveBeenCalled();
    });

    it.each(['{Enter}', ' '])(
      'opens from the keyboard and requests the rule\'s removal with %j',
      async (activationKey) => {
        const requestRemoval = jest.fn();
        renderRuleBox({ requestRemoval }, { canEdit: true });

        await user.tab();
        expect(screen.getByRole('button', { name: 'Select this rule' })).toHaveFocus();
        await user.tab();
        expect(screen.getByRole('button', { name: 'With a score of 70% or higher' })).toHaveFocus();
        await user.tab();
        expect(screen.getByRole('button', { name: saved70PercentRuleBoxMenuName })).toHaveFocus();
        await user.keyboard('{Enter}');
        await user.keyboard('{ArrowDown}');
        expect(screen.getByRole('button', { name: 'Remove rule' })).toHaveFocus();
        await user.keyboard(activationKey);

        expect(requestRemoval).toHaveBeenCalledWith({
          kind: RemovalTargetKind.RuleBox,
          groupId: 10,
          criterionIds: [1],
        });
      },
    );
  });
});
