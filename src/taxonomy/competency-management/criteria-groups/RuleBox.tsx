import {
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Stack } from '@openedx/paragon';
import classNames from 'classnames';
import { useCompetencyAssociations } from '../CompetencyAssociationsContext';
import type { CompetencyCriterion, EffectiveRule, GradeRulePayload } from '../data/types';
import { RemovalTargetKind } from '@src/taxonomy/competency-management/constants';
import CriterionChipList from './CriterionChipList';
import EditConfirmationModal from './EditConfirmationModal';
import { formatScoreSummary } from './formatScoreSummary';
import MoreActionsMenu from './MoreActionsMenu';
import ScoreThresholdField from './ScoreThresholdField';
import messages from './messages';

/** The stage of a score edit on a saved rule box. `draft` is set only when the author came back from the
 * confirmation.
 */
type EditState =
  | { kind: 'closed'; }
  | { kind: 'editing'; draft?: GradeRulePayload; }
  | { kind: 'confirming'; rulePayload: GradeRulePayload; };

export interface RuleBoxProps {
  /** `null` only for the placeholder rule box in the placeholder group. */
  groupId: number | null;
  /** `null` renders the not-yet-saved placeholder box: a hint instead of chips, and a score kept in the context. */
  ruleKey: string | null;
  rule: EffectiveRule;
  criteria: CompetencyCriterion[];
  subsectionNamesByUsageKey: Record<string, string>;
  /** Whether the author can edit the score threshold, and whether the ⋮ menu shows. */
  canEdit?: boolean;
  /** The 1-based position of the box's rule group among the rule groups of its course group, which names the menu
   * of a saved box. Unused for the placeholder group.
   */
  position: number;
  /** The course the box belongs to, which names the menu of a saved box. */
  courseName: string;
  /** Duplicate-score check for this box, used only when `canEdit`. */
  getInlineValidationMessage?: (candidate: GradeRulePayload) => string;
  /** Placeholder only: shown in the score settings popover when another box in the group already uses this score. */
  scoreTakenHint?: string;
  /** Placeholder only: a "Use {score}" link in the score settings popover, for a taken score. */
  scoreSuggestion?: { rulePayload: GradeRulePayload; onApply: () => void; };
  /** Placeholder only: open the score popover on mount. */
  autoOpen?: boolean;
  /** Placeholder only: focus the score settings button once, when the box mounts. */
  focusButtonOnMount?: boolean;
}

/**
 * One rule box: its score threshold, whose score settings button opens the box's settings popover, and its
 * criterion chips, or a hint when it is the placeholder.
 * In a saved group, each box has a ⋮ menu whose Remove rule item discards the placeholder and asks for
 * confirmation before deleting a saved box. Without `canEdit`, there is no menu.
 *
 * A score edit of a saved box asks for confirmation before it is saved. The placeholder keeps its score in the
 * context without one, since nothing has been evaluated against it.
 */
const RuleBox = ({
  groupId,
  ruleKey,
  rule,
  criteria,
  subsectionNamesByUsageKey,
  canEdit = false,
  position,
  courseName,
  getInlineValidationMessage,
  scoreTakenHint,
  scoreSuggestion,
  autoOpen = false,
  focusButtonOnMount = false,
}: RuleBoxProps) => {
  const intl = useIntl();
  const {
    selection,
    selectRuleBox,
    updateRuleScore,
    setPlaceholderRulePayload,
    placeholderDuplicateRejected,
    placeholderDuplicateRejectionCount,
    requestRemoval,
    discardPlaceholderRuleBox,
    isDeletingGroupOrRuleBoxOrCriterion,
    isAssociating,
    competencyName,
    keyboardFocusRequest,
    consumeKeyboardFocusRequest,
  } = useCompetencyAssociations();
  const isSelected = selection?.groupId === groupId && selection?.ruleKey === ruleKey;
  const isPlaceholder = ruleKey === null;
  const ref = useRef<HTMLDivElement>(null);
  const menuToggleId = useId();
  const [editState, setEditState] = useState<EditState>({ kind: 'closed' });
  // The dialog holds focus while it is open, so the request waits for it to close.
  const takesKeyboardFocus = keyboardFocusRequest?.kind === 'ruleBox'
    && keyboardFocusRequest.groupId === groupId
    && keyboardFocusRequest.ruleKey === ruleKey
    && editState.kind !== 'confirming';

  const focusScoreSettingsButton = () => {
    ref.current?.querySelector<HTMLElement>('.score-threshold-field__score-settings-button')
      ?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (takesKeyboardFocus) {
      focusScoreSettingsButton();
      consumeKeyboardFocusRequest();
    }
  }, [takesKeyboardFocus, consumeKeyboardFocusRequest]);

  useEffect(() => {
    if (isSelected) {
      ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [isSelected]);

  const isDuplicateRejected = isPlaceholder && !!scoreTakenHint && placeholderDuplicateRejected;

  const handleScoreChange = (rulePayload: GradeRulePayload): Promise<void> => {
    // With no criteria yet, the score stays in the context until content is picked.
    if (isPlaceholder || groupId === null) {
      setPlaceholderRulePayload(rulePayload);
    } else {
      setEditState({ kind: 'confirming', rulePayload });
    }
    return Promise.resolve();
  };

  // A state.kind of 'confirming' should do nothing, so the popover closing after Save does not drop the edit that is
  // waiting for confirmation.
  const handlePopoverOpenChange = (open: boolean) => {
    setEditState((state) => {
      if (open) {
        return state.kind === 'closed' ? { kind: 'editing' } : state;
      }
      return state.kind === 'editing' ? { kind: 'closed' } : state;
    });
  };

  const handleConfirmationCancel = () => {
    if (editState.kind !== 'confirming') {
      return;
    }
    const draft = editState.rulePayload;
    // The popover returns focus to whatever holds it when it opens. The dialog's focus lock keeps focus off the
    // score settings button until the dialog is gone, so the dialog closes first.
    flushSync(() => setEditState({ kind: 'closed' }));
    focusScoreSettingsButton();
    setEditState({ kind: 'editing', draft });
  };

  const handleConfirm = async () => {
    if (groupId === null || editState.kind !== 'confirming') {
      return;
    }
    await updateRuleScore(groupId, criteria.map((criterion) => criterion.id), editState.rulePayload);
    setEditState({ kind: 'closed' });
  };

  // A saved box owns its popover, so that the confirmation can close it and Cancel can bring it back with the draft.
  // A click outside discards the draft, since only a confirmed edit may change a saved rule.
  const savedBoxFieldProps = isPlaceholder
    ? {}
    : {
      isOpen: editState.kind === 'editing',
      onOpenChange: handlePopoverOpenChange,
      initialDraft: editState.kind === 'editing' ? editState.draft : undefined,
      discardOnOutsideClick: true,
    };

  const handleSelectClick = () => {
    if (groupId !== null && ruleKey !== null) {
      selectRuleBox(groupId, ruleKey);
    }
  };

  const handleRemoveClick = () => {
    if (groupId === null) {
      return;
    }
    if (ruleKey === null) {
      discardPlaceholderRuleBox();
    } else {
      requestRemoval({
        kind: RemovalTargetKind.RuleBox,
        groupId,
        criterionIds: criteria.map((criterion) => criterion.id),
      });
    }
  };

  const richText = { b: (chunks: ReactNode) => <span className="font-weight-bold">{chunks}</span> };

  return (
    <Stack
      ref={ref}
      gap={1.5}
      className={classNames('rule-box position-relative', { 'rule-box--selected': isSelected })}
    >
      {canEdit
        ? (
          <>
            {/* The score settings button is a control, so the select button is a sibling laid under it. */}
            {!isPlaceholder && (
              <button
                type="button"
                className="rule-box__select-button"
                aria-current={isSelected}
                onClick={handleSelectClick}
              >
                <span className="sr-only">{intl.formatMessage(messages.selectRuleBoxButtonLabel)}</span>
              </button>
            )}
            <div className="d-flex align-items-start">
              <div className="flex-grow-1">
                <ScoreThresholdField
                  rulePayload={rule.rulePayload}
                  onChange={handleScoreChange}
                  {...savedBoxFieldProps}
                  getInlineValidationMessage={getInlineValidationMessage}
                  autoOpen={autoOpen}
                  focusButtonOnMount={focusButtonOnMount}
                  scoreTakenHint={scoreTakenHint}
                  hintIsError={isDuplicateRejected}
                  rejectionCount={placeholderDuplicateRejectionCount}
                  scoreSuggestion={scoreSuggestion}
                />
              </div>
              {
                /* `groupId` is null only inside a placeholder group, so its rule box gets no menu here; the group's own
                  menu removes the box with the group. */
              }
              {groupId !== null && (
                <MoreActionsMenu
                  id={menuToggleId}
                  toggleClassName="rule-box__menu-toggle"
                  toggleLabel={isPlaceholder
                    ? intl.formatMessage(messages.placeholderRuleBoxMoreActionsLabel)
                    : intl.formatMessage(messages.ruleBoxMoreActionsLabel, {
                      score: formatScoreSummary(intl, rule.rulePayload),
                      position,
                      courseName,
                    })}
                  removeLabel={intl.formatMessage(messages.removeRuleBoxMenuItem)}
                  disabled={isDeletingGroupOrRuleBoxOrCriterion || isAssociating}
                  onRemove={handleRemoveClick}
                />
              )}
            </div>
          </>
        )
        : (
          <button
            type="button"
            className="rule-box__control stretched-link"
            aria-current={isSelected}
            onClick={handleSelectClick}
          >
            <ScoreThresholdField rulePayload={rule.rulePayload} />
          </button>
        )}
      {isPlaceholder
        ? (
          <div className="rule-box__placeholder-hint text-muted">
            {intl.formatMessage(messages.placeholderRuleBoxHint)}
          </div>
        )
        : (
          <CriterionChipList
            criteria={criteria}
            subsectionNamesByUsageKey={subsectionNamesByUsageKey}
            courseName={courseName}
            canEdit={canEdit}
          />
        )}
      {editState.kind === 'confirming' && (
        <EditConfirmationModal
          isOpen
          title={intl.formatMessage(messages.scoreChangeConfirmationTitle, {
            newScore: formatScoreSummary(intl, editState.rulePayload),
          })}
          body={
            <>
              <p>
                {intl.formatMessage(messages.scoreChangeConfirmationItemsText, { count: criteria.length, ...richText })}
              </p>
              <p>
                {intl.formatMessage(messages.scoreChangeConfirmationFutureText, {
                  competencyName,
                  oldScore: formatScoreSummary(intl, rule.rulePayload),
                  ...richText,
                })}
              </p>
            </>
          }
          errorText={intl.formatMessage(messages.scoreChangeFailedText, {
            oldScore: formatScoreSummary(intl, rule.rulePayload),
          })}
          onConfirm={handleConfirm}
          onCancel={handleConfirmationCancel}
        />
      )}
    </Stack>
  );
};

export default RuleBox;
