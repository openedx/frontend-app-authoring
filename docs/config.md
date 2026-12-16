# App config

Authoring reads the keys below through `getAuthoringConfig()` and `useAuthoringConfig()` in `src/config.ts`. Their defaults are bundled as the app's `defaultConfig`. A test (`src/config.test.tsx`) holds this table, `defaultConfig` and the `AuthoringConfig` type together: the keys here are listed in the same order as in `defaultConfig`.

An operator sets a key in the site config, either for Authoring only or for every app in the site:

```tsx
const siteConfig: SiteConfig = {
  // ...
  commonAppConfig: {
    SUPPORT_URL: 'https://support.example.com',
  },
  apps: [
    { ...authoringApp, config: { ENABLE_ACCESSIBILITY_PAGE: true } },
  ],
};
```

On a site that loads its runtime config from the LMS (`runtimeConfigJsonUrl` pointing at `/api/frontend_site_config/v1/`), the legacy `MFE_CONFIG` keys that have no site config field of their own arrive in `commonAppConfig`, and `MFE_CONFIG_OVERRIDES["authoring"]` (or `["course-authoring"]`) arrives as Authoring's `config`. That is how the keys that used to come from the LMS's MFE config API keep working.

Values that arrive as strings are converted:

- A flag (a `boolean` below) is on when set to `true` or to the string `'true'`. Set to any other value (`false`, `'false'`, `'TRUE'`, `''`, `'0'`, `1`, ...), it is off, even where its default is `true`. A flag that is not set, or set to `null`, gets its default. As before the move to frontend-base, only `'true'` (and now the boolean `true` too) turns a flag on.
- `LIBRARY_UNSUPPORTED_BLOCKS` is an array of block types, or a comma-separated string of them. The empty string is the empty list. Prefer the string form: frontend-base deep-merges an array over the default one index by index, so an array shorter than the default keeps the default's tail. A value of any other form gets the default.
- Any other key that is not set, or set to `null`, gets its default.

"Before" says where the value came from before Authoring moved to frontend-base: `.env` and the `mergeConfig()` block of the old `src/index.jsx` (build time, overridable by the LMS's MFE config API at runtime), `process.env` alone (build time only), `env.config.jsx`, or the MFE config API alone.

| Key                                                 | Type                               | Default                                                                             | What it does                                                                                                   | Before                  |
| --------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `SUPPORT_URL`                                       | `string \| null`                   | `null`                                                                              | Help link in connection error alerts and in the proctoring settings.                                           | `.env`, `mergeConfig()` |
| `SUPPORT_EMAIL`                                     | `string \| null`                   | `null`                                                                              | Not read by any page today.                                                                                    | `.env`, `mergeConfig()` |
| `STUDIO_SHORT_NAME`                                 | `string`                           | `'Studio'`                                                                          | Name of Studio in the import and export pages' text.                                                           | `.env`, `mergeConfig()` |
| `COURSE_TEAM_SUPPORT_EMAIL`                         | `string \| null`                   | `null`                                                                              | Contact address in the course team sidebar.                                                                    | `process.env`           |
| `INVITE_STUDENTS_EMAIL_TO`                          | `string \| null`                   | `null`                                                                              | Recipient of the "invite your students" email link in Schedule & Details.                                      | `process.env`           |
| `EXAMS_BASE_URL`                                    | `string \| null`                   | `null`                                                                              | Base URL of the exams service, for the proctoring settings.                                                    | `.env`, `mergeConfig()` |
| `BBB_LEARN_MORE_URL`                                | `string \| null`                   | `null`                                                                              | "Learn more" link in the BigBlueButton live settings.                                                          | `.env`, `mergeConfig()` |
| `ENABLE_PROGRESS_GRAPH_SETTINGS`                    | `boolean`                          | `false`                                                                             | Shows the progress graph setting in the Progress page settings.                                                | `.env`, `mergeConfig()` |
| `ENABLE_OPEN_MANAGED_TEAM_TYPE`                     | `boolean`                          | `false`                                                                             | Offers the "open managed" group type in the Teams settings.                                                    | `mergeConfig()`         |
| `ENABLE_ACCESSIBILITY_PAGE`                         | `boolean`                          | `false`                                                                             | Turns on the accessibility policy page.                                                                        | `.env`, `mergeConfig()` |
| `ENABLE_TAGGING_TAXONOMY_PAGES`                     | `boolean`                          | `true`                                                                              | Turns on the taxonomy pages and content tagging.                                                               | `.env`, `mergeConfig()` |
| `ENABLE_CERTIFICATE_PAGE`                           | `boolean`                          | `true`                                                                              | Turns on the certificates page and its Settings menu link.                                                     | `.env`, `mergeConfig()` |
| `ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN` | `boolean`                          | `false`                                                                             | Turns on the video uploads page and its Content menu link.                                                     | `.env`, `mergeConfig()` |
| `ENABLE_COURSE_IMPORT_IN_LIBRARY`                   | `boolean`                          | `false`                                                                             | Lets a course be imported into a library.                                                                      | `.env`, `mergeConfig()` |
| `ENABLE_CHECKLIST_QUALITY`                          | `boolean`                          | `true`                                                                              | Shows the quality checklist on the Checklists page.                                                            | `.env`, `mergeConfig()` |
| `ENABLE_UNIT_PAGE_NEW_DESIGN`                       | `boolean`                          | `true`                                                                              | Uses the new design of the unit page.                                                                          | `.env`, `mergeConfig()` |
| `ENABLE_ASSETS_PAGE`                                | `boolean`                          | `false`                                                                             | Links the course outline's alerts to this app's Files page rather than legacy Studio's.                        | `.env`, `mergeConfig()` |
| `LIBRARY_UNSUPPORTED_BLOCKS`                        | `string[]`                         | `['conditional', 'step-builder', 'problem-builder', 'library_content', 'itembank']` | Block types that cannot be added to or edited in a library.                                                    | `.env`, `mergeConfig()` |
| `TINYMCE_LICENSE_KEY`                               | `string \| null`                   | `null` (the editor then uses `'gpl'`)                                               | Commercial TinyMCE license key.                                                                                | `env.config.jsx`        |
| `TINYMCE_EXTERNAL_PLUGINS`                          | `Record<string, string> \| null`   | `null`                                                                              | Premium TinyMCE plugins to load: plugin name to the URL of its `plugin.min.js`.                                | `env.config.jsx`        |
| `TINYMCE_PLUGIN_OPTIONS`                            | `Record<string, unknown> \| null`  | `null`                                                                              | Extra TinyMCE init options for those plugins.                                                                  | `env.config.jsx`        |
| `MEILISEARCH_ENABLED`                               | `boolean`                          | `false`                                                                             | Turns on the Studio header's search button. Set in the LMS's `MFE_CONFIG` when Meilisearch is installed.       | MFE config API          |
| `AGREEMENT_GATING`                                  | `Record<string, string[]> \| null` | `null`                                                                              | Gated feature (`upload`, `upload.videos`, `upload.files`) to the agreement types a user must accept to use it. | MFE config API          |
| `ADMIN_CONSOLE_URL`                                 | `string \| null`                   | `null`                                                                              | Deprecated: links to the Admin Console. To be replaced by the `adminConsole` route role.                       | `.env`, `mergeConfig()` |
| `LEARNING_BASE_URL`                                 | `string \| null`                   | `null`                                                                              | Deprecated: links to a course in Learning. To be replaced by Learning's course route roles.                    | `.env`, `mergeConfig()` |
