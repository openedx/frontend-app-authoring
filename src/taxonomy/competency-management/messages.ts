import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  pageTitle: {
    id: 'course-authoring.competency-management.page.title',
    defaultMessage: '{taxonomyName} | Competencies | {siteName}',
    description: 'Document title of the competency management page: the taxonomy name, the page name and the site name.',
  },
  expandAll: {
    id: 'course-authoring.competency-management.expand-all',
    defaultMessage: 'Expand All',
    description: 'Label for the button that expands every node of the competency tree.',
  },
  collapseAll: {
    id: 'course-authoring.competency-management.collapse-all',
    defaultMessage: 'Collapse All',
    description: 'Label for the button that collapses every node of the competency tree.',
  },
  expandRowButtonLabel: {
    id: 'course-authoring.competency-management.expand-row.button-label',
    defaultMessage: 'Expand',
    description: 'Accessible label for the disclosure button on a collapsed competency tree row.',
  },
  collapseRowButtonLabel: {
    id: 'course-authoring.competency-management.collapse-row.button-label',
    defaultMessage: 'Collapse',
    description: 'Accessible label for the disclosure button on an expanded competency tree row.',
  },
  competencyIdAccessibleLabel: {
    id: 'course-authoring.competency-management.competency-id.accessible-label',
    defaultMessage: 'Competency ID: {externalId}',
    description: 'Screen-reader text naming a Competency ID badge; the visible badge is hidden from screen readers.',
  },
  importCompetencyFrameworkButton: {
    id: 'course-authoring.competency-management.button.import-framework.label',
    defaultMessage: 'Import Competency Framework',
    description: 'Label of the button that opens the competency framework import wizard.',
  },
  alreadyAssociatedToastMessage: {
    id: 'course-authoring.competency-management.already-associated-toast-message',
    defaultMessage: 'This content is already associated with this competency.',
    description: 'Informational toast shown when the author selects a subsection that already has a '
      + 'criterion for the active competency, instead of sending a request that would only fail.',
  },
  createCriterionFailedToastMessage: {
    id: 'course-authoring.competency-management.create-criterion-failed-toast-message',
    defaultMessage: 'There was a problem creating this association. Please try again.',
    description: 'Toast shown when creating a new criterion (associating a subsection with the active '
      + 'competency) fails.',
  },
  createCriterionHierarchyConflictToastMessage: {
    id: 'course-authoring.competency-management.create-criterion-hierarchy-conflict-toast-message',
    defaultMessage: 'This competency can\'t be associated with this content because a parent or child '
      + 'competency already has criteria in this course.',
    description: 'Toast shown in place of the generic create-criterion failure when the backend rejects the '
      + 'new criterion because an ancestor or descendant competency already has criteria in the same course.',
  },
  removeCriterionButtonLabel: {
    id: 'course-authoring.competency-management.remove-criterion-button-label',
    defaultMessage: 'Remove the association with {subsectionName}',
    description: 'Accessible label for the "x" icon button that removes a subsection\'s association with the '
      + 'competency, on a rule box chip and on a subsection row in the course list. {subsectionName} is the name of '
      + 'the subsection.',
  },
});

export default messages;
