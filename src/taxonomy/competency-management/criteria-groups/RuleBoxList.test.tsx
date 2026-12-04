import { useState } from 'react';
import {
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@src/testUtils';
import {
  criterion,
  group,
  mockScrollIntoView,
  MockCompetencyAssociationsProvider,
  systemDefaultProfile,
} from '../__mocks__';
import type { MockCompetencyAssociationsOverrides } from '../__mocks__';
import type { CompetencyCriteriaTree, GradeRulePayload } from '../data/types';
import { buildCompetencyCriteriaGroupsIndex, ruleBoxesForGroup } from '../utils';
import RuleBoxList from './RuleBoxList';

// Group 10 holds two criteria sharing the default profile's rule (101, 102)
// and one with a different override (103).
const response: CompetencyCriteriaTree = {
  groups: [group(10, null, null, 0)],
  criteria: [
    criterion(101, 'block-a', 10),
    criterion(102, 'block-b', 10),
    criterion(103, 'block-c', 10, {
      ruleProfileId: null,
      ruleTypeOverride: 'grade',
      rulePayloadOverride: { op: 'lte', value: 0.9, scale: 'percent' },
    }),
  ],
  archivedCourseKeys: [],
};

const boxes = ruleBoxesForGroup(10, buildCompetencyCriteriaGroupsIndex(response), systemDefaultProfile);

const renderList = (
  selection: { groupId: number; ruleKey: string; } | null = null,
  listedBoxes = boxes,
) => (
  render(
    <MockCompetencyAssociationsProvider value={{ selection }}>
      <RuleBoxList
        groupId={10}
        boxes={listedBoxes}
        subsectionNamesByUsageKey={{ 'block-a': 'Subsection A', 'block-b': 'Subsection B', 'block-c': 'Subsection C' }}
        position={1}
        courseName="Demo Course"
      />
    </MockCompetencyAssociationsProvider>,
  )
);

describe('<RuleBoxList />', () => {
  mockScrollIntoView();
  beforeEach(() => {
    initializeMocks();
  });

  it('renders two criteria sharing a rule as one box, and an override rule as a second box with its own threshold', () => {
    renderList();

    const controls = screen.getAllByRole('button');
    expect(controls.map((control) => control.textContent)).toEqual([
      'With a score of 70% or higher',
      'With a score of 90% or lower',
    ]);
    const [defaultBox, overrideBox] = controls.map((control) => within(control.parentElement!));
    expect(defaultBox.getAllByText(/^Subsection/).map((chip) => chip.textContent)).toEqual([
      'Subsection A',
      'Subsection B',
    ]);
    expect(overrideBox.getAllByText(/^Subsection/).map((chip) => chip.textContent)).toEqual(['Subsection C']);
  });

  it('renders a criterion following the default and one overriding it with the same rule as one box', () => {
    const sameRuleIndex = buildCompetencyCriteriaGroupsIndex({
      groups: [group(10, null, null, 0)],
      criteria: [
        criterion(101, 'block-a', 10),
        criterion(102, 'block-b', 10, {
          ruleProfileId: null,
          ruleTypeOverride: systemDefaultProfile.ruleType,
          rulePayloadOverride: systemDefaultProfile.rulePayload,
        }),
      ],
      archivedCourseKeys: [],
    });
    renderList(null, ruleBoxesForGroup(10, sameRuleIndex, systemDefaultProfile));

    const controls = screen.getAllByRole('button');
    expect(controls).toHaveLength(1);
    expect(controls[0]).toHaveTextContent('With a score of 70% or higher');
    expect(
      within(controls[0].parentElement!).getAllByText(/^Subsection/).map((chip) => chip.textContent),
    ).toEqual(['Subsection A', 'Subsection B']);
  });

  it('gives each saved box a menu button named after its own score, so two boxes in a group differ', () => {
    render(
      <MockCompetencyAssociationsProvider>
        <RuleBoxList
          groupId={10}
          boxes={boxes}
          subsectionNamesByUsageKey={{}}
          canEdit
          position={2}
          courseName="Demo Course"
        />
      </MockCompetencyAssociationsProvider>,
    );

    expect(screen.getByRole('button', {
      name: 'More actions for the rule with a score of 70% or higher in rule group 2 in Demo Course',
    })).toBeInTheDocument();
    expect(screen.getByRole('button', {
      name: 'More actions for the rule with a score of 90% or lower in rule group 2 in Demo Course',
    })).toBeInTheDocument();
  });

  it('marks only the box matching the context selection as current', () => {
    renderList({ groupId: 10, ruleKey: 'grade:lte:0.9:percent' });

    const [defaultBox, overrideBox] = screen.getAllByRole('button');
    expect(defaultBox).toHaveAttribute('aria-current', 'false');
    expect(overrideBox).toHaveAttribute('aria-current', 'true');
  });

  it('marks no box as current when the selected key matches none rendered', () => {
    renderList({ groupId: 10, ruleKey: 'stale-key-that-matches-nothing' });

    screen.getAllByRole('button').forEach((control) => {
      expect(control).toHaveAttribute('aria-current', 'false');
    });
  });

  describe('duplicate-score validation', () => {
    // Boxes: gte 60 (criteria 201) and gte 80 (criteria 202).
    const duplicateCheckResponse: CompetencyCriteriaTree = {
      groups: [group(10, null, null, 0)],
      criteria: [
        criterion(201, 'block-x', 10, {
          ruleProfileId: null,
          ruleTypeOverride: 'grade',
          rulePayloadOverride: { op: 'gte', value: 0.6, scale: 'percent' },
        }),
        criterion(202, 'block-y', 10, {
          ruleProfileId: null,
          ruleTypeOverride: 'grade',
          rulePayloadOverride: { op: 'gte', value: 0.8, scale: 'percent' },
        }),
      ],
      archivedCourseKeys: [],
    };
    const editableBoxes = ruleBoxesForGroup(
      10,
      buildCompetencyCriteriaGroupsIndex(duplicateCheckResponse),
      systemDefaultProfile,
    );

    const renderEditableList = (updateRuleScore: jest.Mock) =>
      render(
        <MockCompetencyAssociationsProvider value={{ updateRuleScore }}>
          <RuleBoxList
            groupId={10}
            boxes={editableBoxes}
            subsectionNamesByUsageKey={{}}
            canEdit
            position={1}
            courseName="Demo Course"
          />
        </MockCompetencyAssociationsProvider>,
      );

    const typeInFirstBox = async (score: string) => {
      const user = userEvent.setup();
      await user.click(screen.getAllByRole('button', { name: /With a score of/ })[0]);
      const firstBoxInput = screen.getByRole('textbox');
      await user.clear(firstBoxInput);
      await user.type(firstBoxInput, score);
      await user.keyboard('{Enter}');
    };

    it('refuses to save a score that duplicates another box\'s rule in the same group', async () => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderEditableList(updateRuleScore);

      await typeInFirstBox('80');

      expect(screen.queryByRole('dialog', { name: /^Change this rule to/ })).not.toBeInTheDocument();
      expect(updateRuleScore).not.toHaveBeenCalled();
      expect(screen.getByText('Another rule box in this group already uses this score.')).toBeInTheDocument();
    });

    it('does not treat retyping a box\'s own score as a duplicate of itself', async () => {
      const updateRuleScore = jest.fn().mockResolvedValue(undefined);
      renderEditableList(updateRuleScore);

      await typeInFirstBox('60');

      expect(screen.queryByRole('dialog', { name: /^Change this rule to/ })).not.toBeInTheDocument();
      expect(updateRuleScore).not.toHaveBeenCalled();
      expect(screen.queryByText('Another rule box in this group already uses this score.')).not.toBeInTheDocument();
    });
  });

  describe('placeholder whose default score another box already uses', () => {
    const renderTakenPlaceholder = (setPlaceholderRulePayload = jest.fn()) =>
      render(
        <MockCompetencyAssociationsProvider
          value={{
            selection: { groupId: 10, ruleKey: null },
            placeholder: { parentRuleGroupId: null, logicOperator: 'OR', rulePayload: null, justAdded: true },
            setPlaceholderRulePayload,
          }}
        >
          <RuleBoxList
            groupId={10}
            boxes={boxes}
            subsectionNamesByUsageKey={{}}
            canEdit
            position={1}
            courseName="Demo Course"
          />
        </MockCompetencyAssociationsProvider>,
      );

    it('explains the clash and offers the nearest unused score', async () => {
      const user = userEvent.setup();
      const setPlaceholderRulePayload = jest.fn();
      renderTakenPlaceholder(setPlaceholderRulePayload);

      expect(screen.getByRole('dialog')).toHaveTextContent(/Another rule in this group already uses 70% or higher/);
      await user.click(screen.getByRole('button', { name: 'Use 75% or higher' }));

      expect(setPlaceholderRulePayload).toHaveBeenCalledWith({ op: 'gte', value: 0.75, scale: 'percent' });
    });

    it('focuses the input after the suggestion is applied, and not after the next typed score', async () => {
      const user = userEvent.setup();
      const StatefulProvider = () => {
        const [rulePayload, setRulePayload] = useState<GradeRulePayload | null>(null);
        return (
          <MockCompetencyAssociationsProvider
            value={{
              selection: { groupId: 10, ruleKey: null },
              placeholder: {
                parentRuleGroupId: null,
                logicOperator: 'OR',
                rulePayload,
                justAdded: rulePayload === null,
              },
              placeholderDuplicateRejected: false,
              setPlaceholderRulePayload: setRulePayload,
            }}
          >
            <RuleBoxList
              groupId={10}
              boxes={boxes}
              subsectionNamesByUsageKey={{}}
              canEdit
              position={1}
              courseName="Demo Course"
            />
          </MockCompetencyAssociationsProvider>
        );
      };
      render(<StatefulProvider />);
      const input = () => screen.getByRole('textbox');

      await user.click(screen.getByRole('button', { name: 'Use 75% or higher' }));
      await waitFor(() => expect(input()).toHaveValue('75'));
      await waitFor(() => expect(input()).toHaveFocus());

      await user.clear(input());
      await user.type(input(), '80');
      await user.keyboard('{Enter}');

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.getByText('80% or higher')).toBeInTheDocument();
    });

    it('opens the just-added placeholder\'s score settings with the percentage selected when its default score is taken', async () => {
      renderTakenPlaceholder();

      expect(screen.getByRole('dialog', { name: 'Competency Completion Rule' })).toBeInTheDocument();
      const input = screen.getByRole('textbox') as HTMLInputElement;
      await waitFor(() => expect(input).toHaveFocus());
      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(input.value.length);
    });
  });

  describe('rejected duplicate placeholder', () => {
    const renderRejected = (count: number, boxesInGroup = boxes) => {
      const ui = (duplicateRejectionCount: number) => (
        <MockCompetencyAssociationsProvider
          value={{
            selection: { groupId: 10, ruleKey: null },
            placeholderDuplicateRejected: true,
            placeholderDuplicateRejectionCount: duplicateRejectionCount,
          }}
        >
          <RuleBoxList
            groupId={10}
            boxes={boxesInGroup}
            subsectionNamesByUsageKey={{}}
            canEdit
            position={1}
            courseName="Demo Course"
          />
        </MockCompetencyAssociationsProvider>
      );
      return { ...render(ui(count)), ui };
    };

    it('opens the dialog with the suggestion link focused and the score input invalid', async () => {
      renderRejected(1);

      expect(screen.getByRole('dialog', { name: 'Competency Completion Rule' })).toBeInTheDocument();
      await waitFor(() => expect(screen.getByRole('button', { name: 'Use 75% or higher' })).toHaveFocus());
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    });

    it('moves focus back to the link on each further rejection', async () => {
      const { rerender, ui } = renderRejected(1);
      const scoreSuggestionLink = () => screen.getByRole('button', { name: 'Use 75% or higher' });
      await waitFor(() => expect(scoreSuggestionLink()).toHaveFocus());
      screen.getByRole('textbox').focus();
      expect(scoreSuggestionLink()).not.toHaveFocus();

      rerender(ui(2));

      await waitFor(() => expect(scoreSuggestionLink()).toHaveFocus());
    });

    it('shows the hint without a link and focuses the score input when no score is free', async () => {
      const takenScores = [70, 75, 80, 85, 90, 95, 100];
      const fullBoxes = ruleBoxesForGroup(
        10,
        buildCompetencyCriteriaGroupsIndex({
          groups: [group(10, null, null, 0)],
          criteria: takenScores.map((percent, i) => (
            i === 0
              ? criterion(300 + i, `block-${i}`, 10)
              : criterion(300 + i, `block-${i}`, 10, {
                ruleProfileId: null,
                ruleTypeOverride: 'grade',
                rulePayloadOverride: { op: 'gte', value: percent / 100, scale: 'percent' },
              })
          )),
          archivedCourseKeys: [],
        }),
        systemDefaultProfile,
      );

      renderRejected(1, fullBoxes);

      expect(screen.getByRole('dialog')).toHaveTextContent(/already uses/);
      expect(screen.queryByRole('button', { name: /^Use / })).not.toBeInTheDocument();
      await waitFor(() => expect(screen.getByRole('textbox')).toHaveFocus());
    });
  });

  describe('placeholder rule box', () => {
    // One real box (gte 75%), distinct from the placeholder's default display of gte 70%.
    const placeholderBoxes = ruleBoxesForGroup(
      10,
      buildCompetencyCriteriaGroupsIndex({
        groups: [group(10, null, null, 0)],
        criteria: [
          criterion(201, 'block-x', 10, {
            ruleProfileId: null,
            ruleTypeOverride: 'grade',
            rulePayloadOverride: { op: 'gte', value: 0.75, scale: 'percent' },
          }),
        ],
        archivedCourseKeys: [],
      }),
      systemDefaultProfile,
    );

    const afterAddPlaceholder = {
      parentRuleGroupId: null,
      logicOperator: 'OR' as const,
      rulePayload: null,
      justAdded: true,
    };

    const renderWithPlaceholder = (
      contextOverrides: MockCompetencyAssociationsOverrides = {},
      canEdit = true,
    ) =>
      render(
        <MockCompetencyAssociationsProvider value={{ selection: { groupId: 10, ruleKey: null }, ...contextOverrides }}>
          <RuleBoxList
            groupId={10}
            boxes={placeholderBoxes}
            subsectionNamesByUsageKey={{}}
            canEdit={canEdit}
            position={1}
            courseName="Demo Course"
          />
        </MockCompetencyAssociationsProvider>,
      );

    it('renders last, showing the system default rule while the author has not set a score', () => {
      const { container } = renderWithPlaceholder({}, false);

      const boxes = container.querySelectorAll('.rule-box');
      expect(boxes).toHaveLength(2);
      expect(boxes[1]).toHaveTextContent('With a score of 70% or higher');
      expect(boxes[1]).toHaveTextContent('Select content below to add it here.');
    });

    it('keeps the score settings closed when the placeholder was not just added', () => {
      renderWithPlaceholder({
        placeholder: { parentRuleGroupId: null, logicOperator: 'OR', rulePayload: null, justAdded: false },
      });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      const scoreSettingsButton = screen.getByRole('button', { name: /With a score of 70% or higher/ });
      expect(scoreSettingsButton).toHaveAttribute('aria-expanded', 'false');
      expect(scoreSettingsButton).not.toHaveFocus();
    });

    it('focuses the just-added placeholder\'s score settings button, with the popover closed, when its default score is free', () => {
      renderWithPlaceholder({ placeholder: afterAddPlaceholder });

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /With a score of 70% or higher/ })).toHaveFocus();
    });

    it('is absent when another rule box in the group is selected', () => {
      const { container } = renderWithPlaceholder({ selection: { groupId: 10, ruleKey: placeholderBoxes[0].key } });

      expect(container.querySelectorAll('.rule-box')).toHaveLength(1);
    });

    // A placeholder has no saved criteria, so its score lives in context until content is picked.
    it('writes a score change to setPlaceholderRulePayload, not updateRuleScore', async () => {
      const user = userEvent.setup();
      const setPlaceholderRulePayload = jest.fn();
      const updateRuleScore = jest.fn();
      renderWithPlaceholder({ placeholder: afterAddPlaceholder, setPlaceholderRulePayload, updateRuleScore });

      await user.click(screen.getByRole('button', { name: /With a score of 70% or higher/ }));
      const placeholderInput = screen.getByRole('textbox');
      await user.clear(placeholderInput);
      await user.type(placeholderInput, '80');
      await user.keyboard('{Enter}');

      expect(setPlaceholderRulePayload).toHaveBeenCalledWith({ op: 'gte', value: 0.8, scale: 'percent' });
      expect(updateRuleScore).not.toHaveBeenCalled();
    });

    it('refuses a score that duplicates the real box\'s rule', async () => {
      const user = userEvent.setup();
      const setPlaceholderRulePayload = jest.fn();
      renderWithPlaceholder({ placeholder: afterAddPlaceholder, setPlaceholderRulePayload });

      await user.click(screen.getByRole('button', { name: /With a score of 70% or higher/ }));
      const placeholderInput = screen.getByRole('textbox');
      await user.clear(placeholderInput);
      await user.type(placeholderInput, '75');
      await user.keyboard('{Enter}');

      expect(screen.getByText('Another rule box in this group already uses this score.')).toBeInTheDocument();
      expect(setPlaceholderRulePayload).not.toHaveBeenCalled();
    });
  });
});
