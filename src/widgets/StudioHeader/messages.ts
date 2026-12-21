import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  logoAlt: {
    id: 'authoring.studioHeader.logo.alt',
    defaultMessage: 'Studio {siteName}',
    description: 'Alternative text of the site logo in the Studio header, which links to Studio home.',
  },
  wordmark: {
    id: 'authoring.studioHeader.logo.wordmark',
    defaultMessage: 'Studio',
    description: 'Name of the authoring tool, shown beside the site logo in the Studio header.',
  },
  adminTab: {
    id: 'authoring.studioHeader.tab.admin',
    defaultMessage: 'Admin',
    description: 'Studio header tab that opens the Admin Console, where roles and permissions are managed.',
  },
  // These use Studio home's tab title IDs, which already have translations.
  coursesTab: {
    id: 'course-authoring.studio-home.courses.tab.title',
    defaultMessage: 'Courses',
  },
  librariesTab: {
    id: 'course-authoring.studio-home.libraries.tab.title',
    defaultMessage: 'Libraries',
  },
  taxonomiesTab: {
    id: 'course-authoring.studio-home.taxonomies.tab.title',
    defaultMessage: 'Taxonomies',
    description: 'Title of Taxonomies tab on the home page',
  },
});

export default messages;
