import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';
import classNames from 'classnames';
import { useCompetencyAssociations } from '../CompetencyAssociationsContext';
import type { BottomTierCompetencyCriteriaGroup, CompetencyGroupLogicOperator } from '../data/types';
import { ruleBoxesForGroup } from '../utils';
import AddControl from './AddControl';
import type { AddControlProps } from './AddControl';
import EditConfirmationModal from './EditConfirmationModal';
import LogicOperatorSelect from './LogicOperatorSelect';
import MoreActionsMenu from './MoreActionsMenu';
import RuleBoxList from './RuleBoxList';
import messages from './messages';

const isInputOrEditableElement = (element: Element | null): boolean => (
  element instanceof HTMLInputElement
  || element instanceof HTMLTextAreaElement
  || element instanceof HTMLSelectElement
  || (element instanceof HTMLElement && element.isContentEditable)
);

export interface CriteriaGroupBoxProps {
  /** `undefined` for the not-yet-saved placeholder group, which reads its any/all logic from the context. */
  group?: BottomTierCompetencyCriteriaGroup;
  subsectionNamesByUsageKey: Record<string, string>;
  /** Whether the author can edit this group's any/all logic and its rule boxes' scores, and whether the ⋮ menus
   * show.
   */
  canEdit: boolean;
  /** The 1-based position of `group` among its course group's rule groups, which names its menu and its rule boxes'
   * menus. Unused for the placeholder.
   */
  position: number;
  /** The course the group belongs to, which names its menu and its rule boxes' menus. */
  courseName: string;
}

/** One bottom-tier group's "By completing any/all of the following"
 * bracket, plus its rule boxes. The "By completing..." band selects the
 * group; the rule boxes are its siblings, not descendants.
 *
 * Choosing the other any/all value on a saved group opens a confirmation dialog, and the dropdown shows the
 * chosen value until the author confirms or cancels. The placeholder group changes at once.
 *
 * A selected rule box scrolls itself into view; the group scrolls only when
 * it is selected and none of its rule boxes is. A saved group with no criteria
 * has no rule key to match, so it is selected as its placeholder rule box by
 * design, and that box scrolls.
 */
const CriteriaGroupBox = (
  { group, subsectionNamesByUsageKey, canEdit, position, courseName }: CriteriaGroupBoxProps,
) => {
  const intl = useIntl();
  const {
    selection,
    competencyName,
    placeholder,
    selectGroup,
    status,
    groupsIndex,
    systemDefaultProfile,
    updateGroupOperator,
    addPlaceholderRuleBox,
    setPlaceholderLogicOperator,
    hasPlaceholder,
    isAssociating,
    courseList,
    deleteGroup,
    isDeletingGroupOrRuleBoxOrCriterion,
    discardPlaceholderGroup,
    keyboardFocusRequest,
    consumeKeyboardFocusRequest,
  } = useCompetencyAssociations();
  const ref = useRef<HTMLDivElement>(null);

  // `null` is the placeholder group's id in `CriteriaSelection`.
  const groupId = group?.id ?? null;
  const logicOperator = group ? group.logicOperator : placeholder.logicOperator;
  const isSelected = selection?.groupId === groupId;
  const boxes = status === 'success' && groupId !== null
    ? ruleBoxesForGroup(groupId, groupsIndex, systemDefaultProfile)
    : [];
  const hasSelectedBox = isSelected &&
    (selection.ruleKey === null || boxes.some((box) => box.key === selection.ruleKey));

  useEffect(() => {
    if (isSelected && !hasSelectedBox) {
      ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [isSelected, hasSelectedBox]);

  const selectButtonRef = useRef<HTMLButtonElement>(null);
  const groupRequest = group !== undefined
      && keyboardFocusRequest?.kind === 'group'
      && keyboardFocusRequest.groupId === group.id
    ? keyboardFocusRequest
    : null;
  const takesKeyboardFocus = groupRequest !== null;
  // A moved selection scrolls its own rule box into view. An unchanged one has nothing else to scroll, so the focus does.
  const selectionMoved = groupRequest?.selectionMoved ?? false;

  useEffect(() => {
    if (takesKeyboardFocus && selectButtonRef.current) {
      // Moving focus off a text field would interrupt the author's typing.
      if (!isInputOrEditableElement(document.activeElement)) {
        selectButtonRef.current.focus({ preventScroll: selectionMoved });
      }
      consumeKeyboardFocusRequest();
    }
  }, [takesKeyboardFocus, selectionMoved, consumeKeyboardFocusRequest]);

  const [pendingLogicOperator, setPendingLogicOperator] = useState<CompetencyGroupLogicOperator | null>(null);
  const operatorToggleRef = useRef<HTMLButtonElement>(null);
  const hadPendingLogicOperator = useRef(false);

  // A refetch that already shows the pending value makes the confirmation moot.
  useEffect(() => {
    if (group && pendingLogicOperator === group.logicOperator) {
      setPendingLogicOperator(null);
    }
  }, [group?.logicOperator, pendingLogicOperator]);

  // The dialog's focus lock returns focus to the hidden menu item that opened it, in a call it defers past the
  // unmount, so the toggle takes focus after that call.
  const focusTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(focusTimer.current), []);
  useEffect(() => {
    if (pendingLogicOperator === null && hadPendingLogicOperator.current) {
      focusTimer.current = setTimeout(() => operatorToggleRef.current?.focus(), 0);
    }
    hadPendingLogicOperator.current = pendingLogicOperator !== null;
  }, [pendingLogicOperator]);

  const handleLogicOperatorChange = (newLogicOperator: CompetencyGroupLogicOperator) => {
    if (!group) {
      setPlaceholderLogicOperator(newLogicOperator);
    } else if (newLogicOperator !== group.logicOperator) {
      setPendingLogicOperator(newLogicOperator);
    }
  };

  const handleConfirm = async () => {
    if (group && pendingLogicOperator) {
      await updateGroupOperator(group.id, pendingLogicOperator);
      setPendingLogicOperator(null);
    }
  };

  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const isMenuDisabled = isDeletingGroupOrRuleBoxOrCriterion || isAssociating;
  // Waits for the toggle to be enabled again, since a disabled button cannot take focus.
  const takesMenuFocus = group !== undefined
    && keyboardFocusRequest?.kind === 'menu'
    && keyboardFocusRequest.groupId === group.id
    && !isMenuDisabled;

  useEffect(() => {
    if (takesMenuFocus && menuToggleRef.current) {
      menuToggleRef.current.focus();
      consumeKeyboardFocusRequest();
    }
  }, [takesMenuFocus, consumeKeyboardFocusRequest]);

  const sentenceLabel = intl.formatMessage(messages.criteriaGroupBoxLabel, {
    operator: logicOperator === 'AND'
      ? intl.formatMessage(messages.logicOperatorAllLabel)
      : intl.formatMessage(messages.logicOperatorAnyLabel),
  });
  const sentence = intl.formatMessage(messages.criteriaGroupBoxLabel, {
    operator: (
      <LogicOperatorSelect
        key="operator"
        className="criteria-group-box__header-operator"
        value={pendingLogicOperator ?? logicOperator}
        toggleRef={operatorToggleRef}
        labels={{
          and: intl.formatMessage(messages.logicOperatorAllLabel),
          or: intl.formatMessage(messages.logicOperatorAnyLabel),
        }}
        onChange={canEdit ? handleLogicOperatorChange : undefined}
      />
    ),
  });

  const requiresAll = pendingLogicOperator === 'AND';
  const richText = { b: (chunks: ReactNode) => <span className="font-weight-bold">{chunks}</span> };

  let disabledReason: AddControlProps['disabledReason'] = null;
  if (isAssociating) {
    disabledReason = 'saving';
  } else if (courseList.isPlaceholderData) {
    // A reload can list other courses, which would discard an unsaved box started now.
    disabledReason = 'loading';
  } else if (isDeletingGroupOrRuleBoxOrCriterion) {
    disabledReason = 'deleting';
  } else if (hasPlaceholder) {
    disabledReason = 'placeholder';
  }

  return (
    <div
      ref={ref}
      className={classNames('criteria-group-box', { 'criteria-group-box--selected': isSelected })}
    >
      {canEdit
        ? (
          // The operator dropdown is a button, so the select control is a sibling laid over the band.
          <div className="criteria-group-box__header-row d-flex align-items-center">
            <div className="criteria-group-box__header flex-grow-1">
              {group && (
                <button
                  ref={selectButtonRef}
                  type="button"
                  className="criteria-group-box__select-button"
                  aria-current={isSelected}
                  onClick={() => selectGroup(group.id)}
                >
                  <span className="sr-only">{sentenceLabel}</span>
                </button>
              )}
              {sentence}
            </div>
            <MoreActionsMenu
              toggleRef={menuToggleRef}
              id={`rule-group-menu-toggle-${group?.id ?? 'placeholder'}`}
              toggleLabel={group
                ? intl.formatMessage(messages.ruleGroupMoreActionsLabel, { position, courseName })
                : intl.formatMessage(messages.placeholderRuleGroupMoreActionsLabel, { courseName })}
              removeLabel={intl.formatMessage(messages.removeRuleGroupMenuItem)}
              disabled={isMenuDisabled}
              onRemove={() => (group ? deleteGroup(group.id) : discardPlaceholderGroup())}
            />
          </div>
        )
        : (
          <button
            ref={selectButtonRef}
            type="button"
            className="criteria-group-box__header"
            aria-current={isSelected}
            onClick={() => group && selectGroup(group.id)}
          >
            {sentence}
          </button>
        )}
      {status === 'success' && (
        <div className="criteria-group-box__rules">
          <RuleBoxList
            groupId={groupId}
            boxes={boxes}
            subsectionNamesByUsageKey={subsectionNamesByUsageKey}
            canEdit={canEdit}
            position={position}
            courseName={courseName}
          />
          {canEdit && groupId !== null && (
            <AddControl
              label={intl.formatMessage(messages.addRuleButtonLabel)}
              accessibleLabel={intl.formatMessage(messages.addRuleAccessibleLabel)}
              disabledReason={disabledReason}
              onClick={() => addPlaceholderRuleBox(groupId)}
            />
          )}
        </div>
      )}
      {group && pendingLogicOperator !== null && (
        <EditConfirmationModal
          isOpen
          title={intl.formatMessage(
            requiresAll ? messages.requireAllConfirmationTitle : messages.requireAnyConfirmationTitle,
          )}
          body={
            <>
              <p>
                {intl.formatMessage(
                  requiresAll ? messages.requireAllConfirmationText : messages.requireAnyConfirmationText,
                )}
              </p>
              <p>{intl.formatMessage(messages.logicChangeFutureText, { competencyName, ...richText })}</p>
            </>
          }
          errorText={intl.formatMessage(
            group.logicOperator === 'OR' ? messages.groupStillSetToAnyText : messages.groupStillSetToAllText,
          )}
          onConfirm={handleConfirm}
          onCancel={() => setPendingLogicOperator(null)}
        />
      )}
    </div>
  );
};

export default CriteriaGroupBox;
