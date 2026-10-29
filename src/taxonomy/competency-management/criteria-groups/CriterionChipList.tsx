import { useIntl } from '@edx/frontend-platform/i18n';
import { useCompetencyAssociations } from '@src/taxonomy/competency-management/CompetencyAssociationsContext';
import type { CompetencyCriterion } from '../data/types';
import { RemovalTargetKind } from '@src/taxonomy/competency-management/constants';
import CriterionChip from './CriterionChip';
import messages from './messages';

export interface CriterionChipListProps {
  criteria: CompetencyCriterion[];
  /** A criterion whose `objectId` isn't among the course outline's subsections (the subsection was deleted, or was
   * added after this tab loaded the outline) renders as an unavailable chip.
   */
  subsectionNamesByUsageKey: Record<string, string>;
  /** Name of the course these criteria belong to. */
  courseName: string;
  /** Shows the remove icon on each chip that isn't unavailable. */
  canEdit?: boolean;
}

/** The chips inside one rule box, one per criterion. */
const CriterionChipList = ({
  criteria,
  subsectionNamesByUsageKey,
  courseName,
  canEdit = false,
}: CriterionChipListProps) => {
  const intl = useIntl();
  const { requestRemoval, isDeletingGroupOrRuleBoxOrCriterion, isAssociating } = useCompetencyAssociations();

  return (
    <div className="criterion-chip-list d-flex flex-wrap">
      {criteria.map((criterion) => {
        const subsectionName = subsectionNamesByUsageKey[criterion.objectId];
        const unavailable = subsectionName === undefined;
        // An unavailable chip gets no remove icon: its criterion can be a valid one whose subsection was added after
        // this tab loaded the outline.
        return (
          <CriterionChip
            key={criterion.id}
            displayName={unavailable ? intl.formatMessage(messages.unknownSubsectionLabel) : subsectionName}
            unavailable={unavailable}
            courseName={courseName}
            disabled={isDeletingGroupOrRuleBoxOrCriterion || isAssociating}
            onRemove={canEdit && !unavailable
              ? () =>
                requestRemoval({
                  kind: RemovalTargetKind.Association,
                  criterionId: criterion.id,
                  returnFocusTo: 'group',
                })
              : undefined}
          />
        );
      })}
    </div>
  );
};

export default CriterionChipList;
