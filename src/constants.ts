export const appId = 'org.openedx.frontend.app.authoring';

// Route roles. A parent route's roles are also active on its children.
export const authoringRole = 'org.openedx.frontend.role.authoring';
// The Admin Console links back to Studio home by this name.
export const studioHomeRole = 'org.openedx.frontend.role.courseAuthoring';
export const studioLibrariesRole = 'org.openedx.frontend.role.studioLibraries';
export const studioTaxonomiesRole = 'org.openedx.frontend.role.studioTaxonomies';
export const authoringCourseRole = 'org.openedx.frontend.role.authoringCourse';
export const authoringLibraryRole = 'org.openedx.frontend.role.authoringLibrary';
export const authoringTaxonomyRole = 'org.openedx.frontend.role.authoringTaxonomy';
// Full-page editor routes: rendered without the shell's header and footer.
export const authoringEditorRole = 'org.openedx.frontend.role.authoringEditor';
// Routes that legacy Studio loads in iframes: also rendered without header and footer.
export const authoringEmbedRole = 'org.openedx.frontend.role.authoringEmbed';

// Roles of other apps that Authoring links to.
export const adminConsoleRole = 'org.openedx.frontend.role.adminConsole';
export const instructorDashboardRole = 'org.openedx.frontend.role.instructorDashboard';
export const learningRole = 'org.openedx.frontend.role.learning';
export const learningCourseRole = 'org.openedx.frontend.role.learningCourse';
export const logoutRole = 'org.openedx.frontend.role.logout';

export const DATE_FORMAT = 'MM/dd/yyyy';
export const TIME_FORMAT = 'HH:mm';
export const DATE_TIME_FORMAT = 'YYYY-MM-DDTHH:mm:ss\\Z';
export const COMMA_SEPARATED_DATE_FORMAT = 'MMMM D, YYYY';
export const DEFAULT_EMPTY_WYSIWYG_VALUE = '<p>&nbsp;</p>';
export const STATEFUL_BUTTON_STATES = {
  default: 'default',
  pending: 'pending',
  error: 'error',
  disable: 'disable',
};

export const USER_ROLES = {
  admin: 'instructor',
  staff: 'staff',
};

export const BADGE_STATES = {
  danger: 'danger',
  secondary: 'secondary',
};

export const NOTIFICATION_MESSAGES = {
  adding: 'Adding',
  saving: 'Saving',
  duplicating: 'Duplicating',
  deleting: 'Deleting',
  copying: 'Copying',
  pasting: 'Pasting',
  discardChanges: 'Discarding changes',
  moving: 'Moving',
  undoMoving: 'Undo moving',
  publishing: 'Publishing',
  hidingFromStudents: 'Hiding from students',
  makingVisibleToStudents: 'Making visible to students',
  empty: '',
};

export const DEFAULT_TIME_STAMP = '00:00';

export const COURSE_CREATOR_STATES = {
  unrequested: 'unrequested',
  pending: 'pending',
  granted: 'granted',
  denied: 'denied',
  disallowedForThisSite: 'disallowed_for_this_site',
} as const;

export const DECODED_ROUTES = {
  COURSE_UNIT: [
    '/container/:blockId/:sequenceId',
    '/container/:blockId',
  ],
};

export const UPLOAD_FILE_MAX_SIZE = 20 * 1024 * 1024; // 100mb

export const COURSE_BLOCK_NAMES = {
  chapter: { id: 'chapter', name: 'Section' },
  sequential: { id: 'sequential', name: 'Subsection' },
  vertical: { id: 'vertical', name: 'Unit' },
  libraryContent: { id: 'library_content', name: 'Library content' },
  splitTest: { id: 'split_test', name: 'Split Test' },
  component: { id: 'component', name: 'Component' },
  itembank: { id: 'itembank', name: 'Problem Bank' },
  legacyLibraryContent: { id: 'library_content', name: 'Randomized Content Block' },
};

export const STUDIO_CLIPBOARD_CHANNEL = 'studio_clipboard_channel';

export const CLIPBOARD_STATUS = {
  loading: 'loading',
  ready: 'ready',
  expired: 'expired',
  error: 'error',
};

export const STRUCTURAL_XBLOCK_TYPES = ['vertical', 'sequential', 'chapter', 'course'];

export const REGEX_RULES = {
  specialCharsRule: /^[a-zA-Z0-9_\-.'*~\s]+$/,
  noSpaceRule: /^\S*$/,
};

/** Height floor for the XBlock iframe in the advanced editor outside fullscreen; 70vh is the value it had inline. */
export const ADVANCED_EDITOR_MIN_HEIGHT = '70vh';

/**
 * Feature policy for iframe, allowing access to certain courseware-related media.
 *
 * We must use the wildcard (*) origin for each feature, as courseware content
 * may be embedded in external iframes. Notably, xblock-lti-consumer is a popular
 * block that iframes external course content.

 * This policy was selected in conference with the edX Security Working Group.
 * Changes to it should be vetted by them (security@edx.org).
 */
export const IFRAME_FEATURE_POLICY =
  'microphone *; camera *; midi *; geolocation *; encrypted-media *; clipboard-write *';

export const iframeStateKeys = {
  iframeHeight: 'iframeHeight',
  hasLoaded: 'hasLoaded',
  showError: 'showError',
  windowTopOffset: 'windowTopOffset',
};

export const iframeMessageTypes = {
  modal: 'plugin.modal',
  resize: 'plugin.resize',
  videoFullScreen: 'plugin.videoFullScreen',
  xblockEvent: 'xblock-event',
  xblockScroll: 'xblock-scroll',
};

export const BROKEN = 'broken';

export const LOCKED = 'locked';

export const MANUAL = 'manual';

export enum AgreementGated {
  UPLOAD = 'upload',
  UPLOAD_VIDEOS = 'upload.videos',
  UPLOAD_FILES = 'upload.files',
}
