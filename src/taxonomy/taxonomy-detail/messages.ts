import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  pageTitle: {
    id: 'course-authoring.taxonomy-detail.page.title',
    defaultMessage: '{taxonomyName} | Taxonomies | {siteName}',
    description: 'Document title of a taxonomy page: the taxonomy name, the section name and the site name.',
  },
  taxonomyDetailsHeader: {
    id: 'course-authoring.taxonomy-detail.side-card.header',
    defaultMessage: 'Taxonomy details',
  },
  taxonomyDetailsName: {
    id: 'course-authoring.taxonomy-detail.side-card.name',
    defaultMessage: 'Title',
  },
  taxonomyDetailsDescription: {
    id: 'course-authoring.taxonomy-detail.side-card.description',
    defaultMessage: 'Description',
  },
  taxonomyDetailsExportID: {
    id: 'course-authoring.taxonomy-detail.side-card.exportID',
    defaultMessage: 'Export ID',
  },
});

export default messages;
