import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  pageTitle: {
    id: 'course-authoring.course-libraries.page.title',
    defaultMessage: '{headingTitle} | {courseName} | {siteName}',
    description: 'Document title of the Libraries page of a course: the page name, the course name and the site name.',
  },
  headingTitle: {
    id: 'course-authoring.course-libraries.header.title',
    defaultMessage: 'Libraries',
    description: 'Title for page',
  },
  headingSubtitle: {
    id: 'course-authoring.course-libraries.header.subtitle',
    defaultMessage: 'Content',
    description: 'Subtitle for page',
  },
  homeTabTitle: {
    id: 'course-authoring.course-libraries.tab.home.title',
    defaultMessage: 'Libraries',
    description: 'Tab title for home tab',
  },
  homeTabDescription: {
    id: 'course-authoring.course-libraries.tab.home.description',
    defaultMessage: 'Your course contains content from these libraries.',
    description: 'Description text for home tab',
  },
  homeTabDescriptionEmpty: {
    id: 'course-authoring.course-libraries.tab.home.description-no-links',
    defaultMessage: 'This course does not use any content from libraries.',
    description: 'Description text for home tab',
  },
  reviewTabTitle: {
    id: 'course-authoring.course-libraries.tab.review.title',
    defaultMessage: 'Review Content Updates',
    description: 'Tab title for review tab',
  },
  reviewTabDescriptionEmpty: {
    id: 'course-authoring.course-libraries.tab.review.description-no-links',
    defaultMessage: 'All components are up to date',
    description: 'Description text for home tab',
  },
  breadcrumbLabel: {
    id: 'course-authoring.course-libraries.downstream-block.breadcrumb.label',
    defaultMessage: 'Location:',
    description: 'Label for breadcrumb in component cards in course libraries page.',
  },
  totalComponentLabel: {
    id: 'course-authoring.course-libraries.libcard.total-component.label',
    defaultMessage: '{totalComponents, plural, one {# component} other {# components}} applied',
    description: 'Prints total components applied from library',
  },
  allUptodateLabel: {
    id: 'course-authoring.course-libraries.libcard.up-to-date.label',
    defaultMessage: 'All components up to date',
    description: 'Shown if all components under a library are up to date',
  },
  outOfSyncCountLabel: {
    id: 'course-authoring.course-libraries.libcard.out-of-sync.label',
    defaultMessage: '{outOfSyncCount, plural, one {# component} other {# components}} out of sync',
    description: 'Prints number of components out of sync from library',
  },
  outOfSyncCountAlertTitle: {
    id: 'course-authoring.course-libraries.libcard.out-of-sync.alert.title',
    defaultMessage: '{outOfSyncCount, plural, one {# library component is} other {# library components are}} out of sync. Review updates to accept or ignore changes',
    description: 'Alert message shown when library components are out of sync',
  },
  outOfSyncCountAlertTitleReadOnly: {
    id: 'course-authoring.course-libraries.libcard.out-of-sync.alert.title.read-only',
    defaultMessage: '{outOfSyncCount, plural, one {# library component is} other {# library components are}} out of sync. Review updates to see what changed',
    description: 'Alert message shown when library components are out of sync and the user can only view, not manage, library updates',
  },
  outOfSyncCountAlertTitleNoLibraryAccess: {
    id: 'course-authoring.course-libraries.libcard.out-of-sync.alert.title.no-library-access',
    defaultMessage: '{outOfSyncCount, plural, one {# library component is} other {# library components are}} out of sync. The course will keep its current content until someone authorized accepts the updates.',
    description: 'Alert message shown when library components are out of sync and the user cannot view their source libraries, so they cannot review the updates',
  },
  reviewUpdatesBtn: {
    id: 'course-authoring.course-libraries.libcard.review-updates.btn.text',
    defaultMessage: 'Review Updates',
    description: 'Action button to review updates',
  },
  outOfSyncCountAlertReviewBtn: {
    id: 'course-authoring.course-libraries.libcard.out-of-sync.alert.review-btn-text',
    defaultMessage: 'Review',
    description: 'Alert review button text',
  },
  librariesV2DisabledError: {
    id: 'course-authoring.course-libraries.alert.error.libraries.v2.disabled',
    defaultMessage: 'This page cannot be shown: Libraries v2 are disabled.',
    description: 'Error message shown to users when trying to load a libraries V2 page while libraries v2 are disabled.',
  },
  cardReviewContentBtn: {
    id: 'course-authoring.course-libraries.review-tab.libcard.review-btn-text',
    defaultMessage: 'Review Updates',
    description: 'Card review button for component/container in review tab',
  },
  cardUpdateContentBtn: {
    id: 'course-authoring.course-libraries.review-tab.libcard.update-btn-text',
    defaultMessage: 'Update',
    description: 'Card update button for component/container in review tab',
  },
  cardIgnoreContentBtn: {
    id: 'course-authoring.course-libraries.review-tab.libcard.ignore-btn-text',
    defaultMessage: 'Ignore',
    description: 'Card ignore button for component/container in review tab',
  },
  updateSingleBlockSuccess: {
    id: 'course-authoring.course-libraries.review-tab.libcard.update-success-toast',
    defaultMessage: 'Success! "{name}" is updated',
    description: 'Success toast message when a component is updated.',
  },
  ignoreSingleBlockSuccess: {
    id: 'course-authoring.course-libraries.review-tab.libcard.ignore-success-toast',
    defaultMessage: '"{name}" will remain out of sync with library content. You will be notified when this component is updated again.',
    description: 'Success toast message when a component update is ignored.',
  },
  searchPlaceholder: {
    id: 'course-authoring.course-libraries.review-tab.search.placeholder',
    defaultMessage: 'Search',
    description: 'Search text box in review tab placeholder text',
  },
  brokenLinkTooltip: {
    id: 'course-authoring.course-libraries.home-tab.broken-link.tooltip',
    defaultMessage: 'Sourced from a library - but the upstream link is broken/invalid.',
    description: 'Tooltip text describing broken link in component listing.',
  },
  genericErrorMessage: {
    id: 'course-authoring.course-libraries.home-tab.error.message',
    defaultMessage: 'Something went wrong! Could not fetch results.',
    description: 'Generic error message displayed when fetching link data fails.',
  },
  viewSectionInCourseLabel: {
    id: 'course-authoring.course-libraries.review-tab.libcard.view-section.label',
    defaultMessage: 'View Section in Course',
    description: 'Label of the button to see the section in the course',
  },
  legacyLibReadyToMigrateAlertTitle: {
    id: 'course-authoring.course-libraries.legacyLibReadyToMigrate.alert.title',
    defaultMessage: 'This course contains {count, plural, one {# legacy library reference} other {# legacy library references}}',
    description: 'Title of alert shown when course contains legacy library content references',
  },
  legacyLibReadyToMigrateAlertDescription: {
    id: 'course-authoring.course-libraries.legacyLibReadyToMigrate.alert.description',
    defaultMessage: 'Legacy library references will no longer be supported and need to be updated to receive future changes.',
    description: 'Description of alert shown when course contains legacy library content references',
  },
  legacyLibReadyToMigrateAlertLearnMoreBtn: {
    id: 'course-authoring.course-libraries.legacyLibReadyToMigrate.alert.learnMoreBtn',
    defaultMessage: 'Learn more',
    description: 'Learn more button text of alert shown when course contains legacy library content references',
  },
  legacyLibReadyToMigrateAlertActionBtn: {
    id: 'course-authoring.course-libraries.legacyLibReadyToMigrate.alert.actionBtn',
    defaultMessage: 'Update library references',
    description: 'Action button text of alert shown when course contains legacy library content references',
  },
  legacyLibReadyToMigrateTaskCompleted: {
    id: 'course-authoring.course-libraries.legacyLibReadyToMigrate.alert.task.completed',
    defaultMessage: 'Successfully updated all legacy library references',
    description: 'Toast text when all legacy library references are updated.',
  },
  legacyLibReadyToMigrateTaskFailed: {
    id: 'course-authoring.course-libraries.legacyLibReadyToMigrate.alert.task.failed',
    defaultMessage: 'Failed to update legacy library references',
    description: 'Toast text when legacy library references fail to update.',
  },
  legacyLibReadyToMigrateTaskInProgress: {
    id: 'course-authoring.course-libraries.legacyLibReadyToMigrate.alert.task.in-progress',
    defaultMessage: 'Updating library references...',
    description: 'Toast text when updating legacy library references is in progress.',
  },
});

export default messages;
