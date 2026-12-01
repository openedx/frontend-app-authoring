import {
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';
import {
  buildMockCompetencyAssociationsContextValue,
  mockScrollIntoView,
  MockCompetencyAssociationsProvider,
  singleGroupResponse,
} from '../__mocks__';
import type { MockCompetencyAssociationsOverrides } from '../__mocks__';
import type { BottomTierCompetencyCriteriaGroup } from '../data/types';
import { CompetencyAssociationsContext } from '../CompetencyAssociationsContext';
import CriteriaGroupBox from './CriteriaGroupBox';

const group = singleGroupResponse.groups.find(({ id }) => id === 10) as BottomTierCompetencyCriteriaGroup;

const allGroup: BottomTierCompetencyCriteriaGroup = { ...group, logicOperator: 'AND' };

const renderBox = (
  contextOverrides: MockCompetencyAssociationsOverrides = {},
  canEdit: boolean = true,
  boxGroup: BottomTierCompetencyCriteriaGroup = group,
) => (
  render(
    <MockCompetencyAssociationsProvider value={contextOverrides}>
      <CriteriaGroupBox
        group={boxGroup}
        subsectionNamesByUsageKey={{}}
        canEdit={canEdit}
        position={2}
        courseName="Demo Course"
      />
    </MockCompetencyAssociationsProvider>,
  )
);

describe('<CriteriaGroupBox /> editing (#794)', () => {
  const scrollIntoView = mockScrollIntoView();
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    initializeMocks();
    user = userEvent.setup();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders the any/all label as plain text with no dropdown when canEdit is false', () => {
    const { container } = renderBox({}, false);

    expect(screen.getByRole('button', { name: 'By completing any of the following' })).toBeInTheDocument();
    expect(container.querySelector('.dropdown-toggle')).not.toBeInTheDocument();
  });

  // The open dialog marks the rest of the page `aria-hidden`, so the toggle is found with `hidden`.
  const getToggle = (name: string) => (
    screen.getAllByRole('button', { name, hidden: true }).find((el) => el.classList.contains('dropdown-toggle'))!
  );

  const chooseAll = async () => {
    await user.click(screen.getByRole('button', { name: 'any' }));
    await user.click(screen.getByRole('button', { name: 'all' }));
  };

  const chooseAnyOnAllGroup = async () => {
    await user.click(screen.getByRole('button', { name: 'all' }));
    await user.click(screen.getByRole('button', { name: 'any' }));
  };

  describe('any/all confirmation on a saved group', () => {
    it('shows the confirmation for all, with the dropdown at the pending value, and saves nothing', async () => {
      const updateGroupOperator = jest.fn().mockResolvedValue(undefined);
      renderBox({ updateGroupOperator });

      await chooseAll();

      const dialog = screen.getByRole('dialog', { name: 'Require all content in this group?' });
      expect(dialog).toHaveTextContent(
        'Learners will need to meet the score on every content item in this group, not just one.',
      );
      expect(dialog).toHaveTextContent(
        'This only affects future evaluations of Competency. Learners already evaluated keep the status they have.',
      );
      expect(within(dialog).getByText('Competency')).toHaveClass('font-weight-bold');
      expect(getToggle('all')).toBeInTheDocument();
      expect(updateGroupOperator).not.toHaveBeenCalled();
    });

    it('shows the any wording when choosing any on an all group', async () => {
      renderBox({}, true, allGroup);

      await chooseAnyOnAllGroup();

      expect(screen.getByRole('dialog', { name: 'Require any content in this group?' })).toHaveTextContent(
        'Learners will need to meet the score on just one content item in this group, not every one.',
      );
    });

    it('saves the pending operator when confirmed, then closes the dialog', async () => {
      const updateGroupOperator = jest.fn().mockResolvedValue(undefined);
      renderBox({ updateGroupOperator });

      await chooseAll();
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' }));

      expect(updateGroupOperator).toHaveBeenCalledWith(10, 'AND');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('switches the dropdown back to the previous value when cancelled, and saves nothing', async () => {
      const updateGroupOperator = jest.fn().mockResolvedValue(undefined);
      renderBox({ updateGroupOperator });

      await chooseAll();
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(getToggle('any')).toBeInTheDocument();
      expect(updateGroupOperator).not.toHaveBeenCalled();
    });

    it('switches the dropdown back when the dialog is dismissed with Escape', async () => {
      const updateGroupOperator = jest.fn().mockResolvedValue(undefined);
      renderBox({ updateGroupOperator });

      await chooseAll();
      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(getToggle('any')).toBeInTheDocument();
      expect(updateGroupOperator).not.toHaveBeenCalled();
    });

    it('does nothing when the value already in effect is chosen', async () => {
      const updateGroupOperator = jest.fn().mockResolvedValue(undefined);
      renderBox({ updateGroupOperator });

      await user.click(screen.getByRole('button', { name: 'any' }));
      await user.click(screen.getAllByText('any')[1]);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(updateGroupOperator).not.toHaveBeenCalled();
    });

    it('closes the confirmation when a refetch shows the pending value', async () => {
      const { rerender } = renderBox();

      await chooseAll();
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      rerender(
        <MockCompetencyAssociationsProvider>
          <CriteriaGroupBox
            group={allGroup}
            subsectionNamesByUsageKey={{}}
            canEdit
            position={2}
            courseName="Demo Course"
          />
        </MockCompetencyAssociationsProvider>,
      );

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('shows the failure, keeps the pending value and allows a retry when the save is rejected', async () => {
      const updateGroupOperator = jest.fn()
        .mockRejectedValueOnce(new Error('boom'))
        .mockResolvedValueOnce(undefined);
      renderBox({ updateGroupOperator });

      await chooseAll();
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByText('Couldn\'t save this change')).toBeInTheDocument();
      expect(screen.getByText('This group is still set to any. Try again, or cancel to keep it as it is.'))
        .toBeInTheDocument();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(getToggle('all')).toBeInTheDocument();

      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' }));

      expect(updateGroupOperator).toHaveBeenCalledTimes(2);
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });

    it('names the current value "all" in the failure text of an all group', async () => {
      const updateGroupOperator = jest.fn().mockRejectedValue(new Error('boom'));
      renderBox({ updateGroupOperator }, true, allGroup);

      await chooseAnyOnAllGroup();
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByText('This group is still set to all. Try again, or cancel to keep it as it is.'))
        .toBeInTheDocument();
    });

    it('shows no stale error in a reopened confirmation after a refetch closed it', async () => {
      const updateGroupOperator = jest.fn().mockRejectedValue(new Error('boom'));
      const { rerender } = renderBox({ updateGroupOperator });

      await chooseAll();
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save changes' }));
      expect(await screen.findByText('Couldn\'t save this change')).toBeInTheDocument();

      rerender(
        <MockCompetencyAssociationsProvider value={{ updateGroupOperator }}>
          <CriteriaGroupBox
            group={allGroup}
            subsectionNamesByUsageKey={{}}
            canEdit
            position={2}
            courseName="Demo Course"
          />
        </MockCompetencyAssociationsProvider>,
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

      await user.click(getToggle('all'));
      await user.click(
        screen.getAllByRole('button', { name: 'any' }).find((el) => !el.classList.contains('dropdown-toggle'))!,
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.queryByText('Couldn\'t save this change')).not.toBeInTheDocument();
    });

    it.each(['Cancel', 'Save changes'])('returns focus to the dropdown toggle after %s', async (buttonName) => {
      const updateGroupOperator = jest.fn().mockResolvedValue(undefined);
      renderBox({ updateGroupOperator });

      await chooseAll();
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: buttonName }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      await waitFor(() => expect(getToggle('any')).toHaveFocus());
    });

    it('moves focus into the confirmation', async () => {
      renderBox();

      await chooseAll();

      expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    });
  });

  it('changes the placeholder group\'s operator immediately, with no confirmation', async () => {
    const setPlaceholderLogicOperator = jest.fn();
    const updateGroupOperator = jest.fn();
    render(
      <MockCompetencyAssociationsProvider value={{ setPlaceholderLogicOperator, updateGroupOperator }}>
        <CriteriaGroupBox subsectionNamesByUsageKey={{}} canEdit position={3} courseName="Demo Course" />
      </MockCompetencyAssociationsProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'any' }));
    await user.click(screen.getByRole('button', { name: 'all' }));

    expect(setPlaceholderLogicOperator).toHaveBeenCalledWith('AND');
    expect(updateGroupOperator).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('selects the group when its select button is clicked', async () => {
    const selectGroup = jest.fn();
    renderBox({ selectGroup });

    await user.click(screen.getByRole('button', { name: 'By completing any of the following' }));

    expect(selectGroup).toHaveBeenCalledWith(10);
  });

  it('does not select the group when the operator dropdown is used', async () => {
    const selectGroup = jest.fn();
    renderBox({ selectGroup });

    await user.click(screen.getByRole('button', { name: 'any' }));

    expect(selectGroup).not.toHaveBeenCalled();
  });

  it('never nests a button inside another', () => {
    renderBox();

    screen.getAllByRole('button').forEach((button) => {
      expect(within(button).queryByRole('button')).not.toBeInTheDocument();
    });
  });

  it('"Add Rule" starts a placeholder rule box in the card\'s own group', async () => {
    const addPlaceholderRuleBox = jest.fn();
    renderBox({ addPlaceholderRuleBox });

    await user.click(screen.getByRole('button', { name: 'Add Rule' }));

    expect(addPlaceholderRuleBox).toHaveBeenCalledWith(10);
  });

  it.each([
    ['a placeholder already exists', { hasPlaceholder: true }, 'Fill in the empty box before adding another.'],
    [
      'a rule is being saved',
      { isAssociating: true },
      'Wait for the save to finish before adding another.',
    ],
    [
      'a group is being removed',
      { isDeletingGroupOrRuleBoxOrCriterion: true },
      'Wait for the removal to finish before adding another.',
    ],
    [
      'a rule is being saved and a placeholder exists',
      { isAssociating: true, hasPlaceholder: true },
      'Wait for the save to finish before adding another.',
    ],
  ])('disables "Add Rule" and explains why while %s', async (_name, overrides, text) => {
    const addPlaceholderRuleBox = jest.fn();
    renderBox({ ...overrides, addPlaceholderRuleBox });

    const addRuleButton = screen.getByRole('button', { name: 'Add Rule' });
    expect(addRuleButton).toHaveAttribute('aria-disabled', 'true');
    expect(addRuleButton).toHaveAccessibleDescription(text);

    await user.click(addRuleButton);
    expect(addPlaceholderRuleBox).not.toHaveBeenCalled();
  });

  it('hides "Add Rule" when canEdit is false', () => {
    renderBox({}, false);

    expect(screen.queryByRole('button', { name: 'Add Rule' })).not.toBeInTheDocument();
  });

  it.each(
    [
      ['AND', 'all', 'any', 'OR'],
      ['OR', 'any', 'all', 'AND'],
    ] as const,
  )(
    'edits a placeholder card\'s operator from %s through setPlaceholderLogicOperator, not updateGroupOperator',
    async (current, currentLabel, pickedLabel, expected) => {
      const setPlaceholderLogicOperator = jest.fn();
      const updateGroupOperator = jest.fn();
      render(
        <MockCompetencyAssociationsProvider
          value={{
            selection: { groupId: null, ruleKey: null },
            placeholder: { parentRuleGroupId: 1, logicOperator: current, rulePayload: null, justAdded: false },
            setPlaceholderLogicOperator,
            updateGroupOperator,
          }}
        >
          <CriteriaGroupBox subsectionNamesByUsageKey={{}} canEdit position={3} courseName="Demo Course" />
        </MockCompetencyAssociationsProvider>,
      );

      await user.click(screen.getByRole('button', { name: currentLabel }));
      await user.click(screen.getByText(pickedLabel));

      expect(setPlaceholderLogicOperator).toHaveBeenCalledWith(expected);
      expect(updateGroupOperator).not.toHaveBeenCalled();
    },
  );

  it('renders no add control and no rule boxes when the panel failed, even with a loaded group index', () => {
    const loaded = buildMockCompetencyAssociationsContextValue();
    render(
      <CompetencyAssociationsContext.Provider value={{ ...loaded, status: 'error', error: new Error('boom') }}>
        <CriteriaGroupBox group={group} subsectionNamesByUsageKey={{}} canEdit position={2} courseName="Demo Course" />
      </CompetencyAssociationsContext.Provider>,
    );

    expect(screen.queryByRole('button', { name: 'Add Rule' })).not.toBeInTheDocument();
    expect(document.querySelector('.rule-box')).not.toBeInTheDocument();
  });

  it('scrolls the placeholder rule box once, not the group', () => {
    renderBox({ selection: { groupId: 10, ruleKey: null } });

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toHaveClass('rule-box');
  });

  describe('delete control', () => {
    const openMenu = (name = 'More actions for rule group 2 in Demo Course') => (
      user.click(screen.getByRole('button', { name }))
    );

    it('calls deleteGroup with its own id, without selecting the group, when Remove group is chosen', async () => {
      const deleteGroup = jest.fn();
      const selectGroup = jest.fn();
      renderBox({ deleteGroup, selectGroup });

      await openMenu();
      await user.click(screen.getByRole('button', { name: 'Remove group' }));

      expect(deleteGroup).toHaveBeenCalledWith(10);
      expect(selectGroup).not.toHaveBeenCalled();
    });

    it('renders no menu when canEdit is false', () => {
      renderBox({}, false);

      expect(screen.queryByRole('button', { name: 'More actions for rule group 2 in Demo Course' })).not
        .toBeInTheDocument();
    });

    it.each([
      ['a delete', { isDeletingGroupOrRuleBoxOrCriterion: true }],
      ['a create', { isAssociating: true }],
    ])('disables the menu button while %s is in flight', (_name, overrides) => {
      renderBox(overrides);

      expect(screen.getByRole('button', { name: 'More actions for rule group 2 in Demo Course' })).toBeDisabled();
    });

    it('lets the placeholder group\'s menu discard it without calling deleteGroup', async () => {
      const deleteGroup = jest.fn();
      const discardPlaceholderGroup = jest.fn();
      render(
        <MockCompetencyAssociationsProvider
          value={{ selection: { groupId: null, ruleKey: null }, deleteGroup, discardPlaceholderGroup }}
        >
          <CriteriaGroupBox subsectionNamesByUsageKey={{}} canEdit position={3} courseName="Demo Course" />
        </MockCompetencyAssociationsProvider>,
      );

      await openMenu('More actions for the new rule group in Demo Course');
      await user.click(screen.getByRole('button', { name: 'Remove group' }));

      expect(discardPlaceholderGroup).toHaveBeenCalledTimes(1);
      expect(deleteGroup).not.toHaveBeenCalled();
    });

    it('gives the placeholder group\'s own rule box no menu, since the group\'s menu removes both', () => {
      render(
        <MockCompetencyAssociationsProvider value={{ selection: { groupId: null, ruleKey: null } }}>
          <CriteriaGroupBox subsectionNamesByUsageKey={{}} canEdit position={3} courseName="Demo Course" />
        </MockCompetencyAssociationsProvider>,
      );

      expect(screen.getByText('Select content below to add it here.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'More actions for the new rule group in Demo Course' }))
        .toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^More actions for the (rule with|new rule$)/ })).not
        .toBeInTheDocument();
    });

    it.each([
      ['editable', true],
      ['read-only', false],
    ])(
      'takes keyboard focus on its header button when a request names it, then consumes the request (%s)',
      (_name, canEdit) => {
        const consumeKeyboardFocusRequest = jest.fn();
        renderBox(
          { keyboardFocusRequest: { kind: 'group', groupId: 10, selectionMoved: true }, consumeKeyboardFocusRequest },
          canEdit,
        );

        expect(screen.getByRole('button', { name: 'By completing any of the following' })).toHaveFocus();
        expect(consumeKeyboardFocusRequest).toHaveBeenCalledTimes(1);
      },
    );

    it.each([true, false])(
      'focuses the select button, scrolling only when selection did not move (selectionMoved: %s)',
      (selectionMoved) => {
        const focus = jest.spyOn(HTMLButtonElement.prototype, 'focus');
        renderBox({ keyboardFocusRequest: { kind: 'group', groupId: 10, selectionMoved } });

        expect(focus).toHaveBeenCalledWith({ preventScroll: selectionMoved });
      },
    );

    it('leaves focus in a text field when a finished delete asks the group to take focus, and still consumes the request', async () => {
      const consumeKeyboardFocusRequest = jest.fn();
      const { rerender } = renderBox();
      await user.click(screen.getAllByRole('button', { name: /With a score of/ })[0]);
      await user.click(screen.getByRole('textbox'));
      const focus = jest.spyOn(HTMLButtonElement.prototype, 'focus');

      rerender(
        <MockCompetencyAssociationsProvider
          value={{
            keyboardFocusRequest: { kind: 'group', groupId: 10, selectionMoved: true },
            consumeKeyboardFocusRequest,
          }}
        >
          <CriteriaGroupBox
            group={group}
            subsectionNamesByUsageKey={{}}
            canEdit
            position={2}
            courseName="Demo Course"
          />
        </MockCompetencyAssociationsProvider>,
      );

      expect(screen.getByRole('textbox')).toHaveFocus();
      // The open score popover returns focus to the text field by itself, so the call that would take it is checked.
      expect(focus).not.toHaveBeenCalledWith({ preventScroll: true });
      expect(consumeKeyboardFocusRequest).toHaveBeenCalledTimes(1);
    });

    it('takes keyboard focus on its menu button when a menu request names it, then consumes the request', () => {
      const consumeKeyboardFocusRequest = jest.fn();
      renderBox({ keyboardFocusRequest: { kind: 'menu', groupId: 10 }, consumeKeyboardFocusRequest });

      expect(screen.getByRole('button', { name: 'More actions for rule group 2 in Demo Course' })).toHaveFocus();
      expect(consumeKeyboardFocusRequest).toHaveBeenCalledTimes(1);
    });

    it('leaves a menu request pending while the menu button is still disabled', () => {
      const consumeKeyboardFocusRequest = jest.fn();
      renderBox({
        keyboardFocusRequest: { kind: 'menu', groupId: 10 },
        consumeKeyboardFocusRequest,
        isDeletingGroupOrRuleBoxOrCriterion: true,
      });

      expect(consumeKeyboardFocusRequest).not.toHaveBeenCalled();
    });

    it('ignores a menu request that names another group', () => {
      const consumeKeyboardFocusRequest = jest.fn();
      renderBox({ keyboardFocusRequest: { kind: 'menu', groupId: 99 }, consumeKeyboardFocusRequest });

      expect(screen.getByRole('button', { name: 'More actions for rule group 2 in Demo Course' })).not.toHaveFocus();
      expect(consumeKeyboardFocusRequest).not.toHaveBeenCalled();
    });

    it('ignores a keyboard focus request that names another group', () => {
      const consumeKeyboardFocusRequest = jest.fn();
      renderBox({
        keyboardFocusRequest: { kind: 'group', groupId: 99, selectionMoved: true },
        consumeKeyboardFocusRequest,
      });

      expect(screen.getByRole('button', { name: 'By completing any of the following' })).not.toHaveFocus();
      expect(consumeKeyboardFocusRequest).not.toHaveBeenCalled();
    });
  });
});
