import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  sidebarSectionSummary: {
    id: 'course-authoring.unit-page.sidebar.info.section.summary',
    defaultMessage: 'Unit Content Summary',
    description: 'Title for the summary section in the Unit info sidebar',
  },
  sidebarSectionSummaryDefault: {
    id: 'course-authoring.unit-page.sidebar.info.section.summary-default',
    defaultMessage: 'Content Summary',
    description: 'Title for the summary section in the info sidebar',
  },
  sidebarSectionTaxonomies: {
    id: 'course-authoring.unit-page.sidebar.info.section.taxonomies',
    defaultMessage: 'Taxonomy Alignments',
    description: 'Title for the taxonomies section in the Unit info sidebar',
  },
  sidebarInfoDetailsTab: {
    id: 'course-authoring.unit-page.sidebar.info.details-tab',
    defaultMessage: 'Details',
    description: 'Label for the details tab of the unit info sidebar',
  },
  sidebarInfoSettingsTab: {
    id: 'course-authoring.unit-page.sidebar.info.settings-tab',
    defaultMessage: 'Settings',
    description: 'Label for the settings tab of the unit info sidebar',
  },
  locationCopiedText: {
    id: 'course-authoring.unit-page.sidebar.info.copied-location',
    defaultMessage: 'Location ID saved in the Clipboard',
    description: 'Toast messages when the user copied an unit location ID',
  },
});

export default messages;
