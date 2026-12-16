# frontend-base codemod

A one-off codemod that ports this repository's sources from `@edx/frontend-platform` to `@openedx/frontend-base` (#3399): imports, config reads, test config and mocks. What it cannot rewrite safely, it leaves in place with a marker for the chunk that owns the code. It lives here until the conversion closes out.

It is AST-based (jscodeshift and recast over Babel's TypeScript/JSX parser), idempotent (a second run changes nothing) and formats what it changes with the repository's own dprint.

## Running it

From the repository root, once:

```sh
npm --prefix scripts/frontend-base-codemod ci
```

Then:

```sh
node scripts/frontend-base-codemod/src/cli.ts src
```

With no paths it does `src`. (The first run, recorded in that commit's message, was over `src` and `plugins`: the course apps have since moved from `plugins/` to `src/widgets/`.) It also takes single files, which is how to re-run it over what a merge from `master` brought in:

```sh
node scripts/frontend-base-codemod/src/cli.ts $(git diff --name-only --diff-filter=AM HEAD~1 -- src)
```

Options:

| Option            | What it does                                                                          |
| ----------------- | ------------------------------------------------------------------------------------- |
| `--check`         | Changes nothing, and exits 1 if any file would change. This is the idempotency check. |
| `--dry-run`       | Changes nothing, prints the report.                                                   |
| `--no-format`     | Writes the transformed files without running dprint on them.                          |
| `--report <file>` | Also writes the report as JSON.                                                       |

It processes `.js`, `.jsx`, `.ts` and `.tsx` files (tests and mocks included) and skips what other chunks delete or rebuild: `src/index.jsx`, `src/head/`, `src/stubs/`, `src/setupTest.js`, `src/testUtils.tsx`, `src/editors/editorTestRender.tsx`, `src/editors/setupEditorTest.js`, `src/i18n/`, `scripts/`, and anything under `node_modules` or `dist`. Changed files are formatted the way `npm run lint:fix` does it, `messages.{js,ts}` files with `dprint.messages.json`, and parsed once more after formatting.

The report gives, per rule, how many files it changed and how many markers it added, then every marker present in the processed files with its count, overall and by area.

### Checking the result

```sh
npm --prefix scripts/frontend-base-codemod test
npm --prefix scripts/frontend-base-codemod run types
node scripts/frontend-base-codemod/src/check-imports.ts [--frontend-base <dir>] [paths...]
```

`check-imports` checks that every name imported from `@openedx/frontend-base` under `src` is one of its root exports, and a value where it is imported as one. It reads frontend-base from `node_modules/@openedx/frontend-base`, or from `--frontend-base`, which takes a checkout (its built `dist/index.d.ts`, or `index.ts`) or an unpacked package. The unit tests run the same check over the name table below when `FRONTEND_BASE=<dir>` is set or the package is installed, and skip it otherwise.

## Markers

Anything a rule cannot fully rewrite gets a comment on its own line directly above the statement (or, inside JSX, above the element) that needs a human:

```js
// FB-TODO(course-team): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
```

```jsx
{/* FB-TODO(course-libraries): PUBLIC_PATH is gone: build this link as a router path */}
```

The area is the first directory under `src/`, `src` for files directly in it, and `plugins` for everything under `plugins/`. Each feature chunk owns the markers in its area: `rg "FB-TODO" src/<area>` is empty when it is done. A JSX element whose text children carry meaningful edge whitespace gets its marker on the enclosing statement instead, since reprinting its children would change what renders.

## Rules

| Rule                     | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `platform-imports`       | Every import from `@edx/frontend-platform` and its subpaths becomes one `import { ... } from '@openedx/frontend-base'` per file, merged into an existing one if there is one. Local aliases and `import type` are kept (mixed into one declaration as inline `type`). Renamed names are renamed at every use (see the table). Names frontend-base does not have stay in what is left of the platform import when the file still uses them, with a marker at each use; unused ones are dropped. Also adds the frontend-base names, `getAuthoringConfig` (`@src/config`) and `appId` (`@src/constants`) that the other rules need, and rewrites `from '@edx/frontend-platform...'` in usage examples inside comments. |
| `config-reads`           | `getConfig().KEY`, `getConfig()?.KEY`, `getConfig()['KEY']`, `const { KEY } = getConfig()` and `process.env.KEY`, per the config tables below. `process.env.NODE_ENV` and bare `process.env` are left alone. Comparisons are not touched (`=== 'true'` stays). `getConfig()` used as an object, mocked (`getConfig.mockReturnValue`, `jest.mocked(getConfig)`), or `process.env.KEY` assigned to: marker.                                                                                                                                                                                                                                                                                                           |
| `ensure-config`          | `ensureConfig([...], '...')` statements are deleted, at module scope or not. Any other use: marker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `merge-config`           | In test files, `mergeConfig({...})` and `setConfig({ ...getConfig(), ... })` are split into `mergeSiteConfig({ <site fields> })` and `mergeAppConfig(appId, { <app keys> })` when every key is in the tables (route-role keys go to the app config, with a marker). Otherwise, and for any `setConfig()` that does not spread the current config, and outside tests: marker.                                                                                                                                                                                                                                                                                                                                        |
| `jest-mocks`             | `jest.mock('@edx/frontend-platform[/sub]', factory)` calls whose factory is `() => ({...})` or `() => { return {...}; }`, with or without their own `...jest.requireActual(...)`, merge into one `jest.mock('@openedx/frontend-base', () => ({ ...jest.requireActual('@openedx/frontend-base'), <the mocked names> }))`, renaming mocked names per the table. A mock without a factory, with another factory shape, or that mocks a name frontend-base does not have: marker. `jest.requireActual('@edx/frontend-platform...')` elsewhere points at `@openedx/frontend-base`; `jest.unmock` of a platform module: marker.                                                                                           |
| `course-authoring-alias` | `CourseAuthoring/...` becomes `@src/...` in imports, re-exports, `require()`, `jest.mock()`, `jest.requireActual()` and the like.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `plugin-slots`           | `@src/plugin-slots/...` and relative paths into `src/plugin-slots/` point at `slots/` instead. Only acts once `src/slots/` exists and `src/plugin-slots/` does not (F8 does the rename).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `marker-only`            | Imports and `jest.mock`s of `@openedx/frontend-plugin-framework` (port to the Slot API, F8), `@edx/frontend-component-header` and `@edx/frontend-component-footer` (the Studio header and footer are removed, F7) and `@edx/frontend-enterprise-hotjar` (dropped) get a marker and stay. So does each use of the platform's `history` and `getPath`.                                                                                                                                                                                                                                                                                                                                                                |
| `dynamic-imports`        | `import('@src/...')` and `import('CourseAuthoring/...')`, including template literals starting that way, get a marker: paths inside `import()` must be relative, because `tsc-alias` does not rewrite them. Relative paths are left alone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

### Config tables

Site config, read with `getSiteConfig()` (`SITE_CONFIG_TRANSLATION_MAP` from `frontend-base-compat`, minus `LOGO_URL`):

| Legacy key                        | Site config field              |
| --------------------------------- | ------------------------------ |
| `SITE_NAME`                       | `siteName`                     |
| `BASE_URL`                        | `baseUrl`                      |
| `LMS_BASE_URL`                    | `lmsBaseUrl`                   |
| `LOGIN_URL`                       | `loginUrl`                     |
| `LOGOUT_URL`                      | `logoutUrl`                    |
| `STUDIO_BASE_URL`                 | `cmsBaseUrl`                   |
| `ACCESS_TOKEN_COOKIE_NAME`        | `accessTokenCookieName`        |
| `LANGUAGE_PREFERENCE_COOKIE_NAME` | `languagePreferenceCookieName` |
| `USER_INFO_COOKIE_NAME`           | `userInfoCookieName`           |
| `CSRF_TOKEN_API_PATH`             | `csrfTokenApiPath`             |
| `REFRESH_ACCESS_TOKEN_API_PATH`   | `refreshAccessTokenApiPath`    |
| `SEGMENT_KEY`                     | `segmentKey`                   |

App config, read with `getAuthoringConfig().KEY` from `@src/config`: `SUPPORT_URL`, `SUPPORT_EMAIL`, `STUDIO_SHORT_NAME`, `COURSE_TEAM_SUPPORT_EMAIL`, `INVITE_STUDENTS_EMAIL_TO`, `EXAMS_BASE_URL`, `BBB_LEARN_MORE_URL`, `ENABLE_PROGRESS_GRAPH_SETTINGS`, `ENABLE_OPEN_MANAGED_TEAM_TYPE`, `ENABLE_ACCESSIBILITY_PAGE`, `ENABLE_TAGGING_TAXONOMY_PAGES`, `ENABLE_CERTIFICATE_PAGE`, `ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN`, `ENABLE_COURSE_IMPORT_IN_LIBRARY`, `ENABLE_CHECKLIST_QUALITY`, `ENABLE_UNIT_PAGE_NEW_DESIGN`, `ENABLE_ASSETS_PAGE`, `LIBRARY_UNSUPPORTED_BLOCKS`, `TINYMCE_LICENSE_KEY`, `TINYMCE_EXTERNAL_PLUGINS`, `TINYMCE_PLUGIN_OPTIONS`, `MEILISEARCH_ENABLED`, `AGREEMENT_GATING`.

Route roles later, read from the app config with a marker until then: `ADMIN_CONSOLE_URL` (the `adminConsole` role) and `LEARNING_BASE_URL` (Learning's course roles).

`PUBLIC_PATH`: left as it is, with a marker. In-app links become router paths.

Dropped, left as they are with a marker: `HOTJAR_*`, `FAVICON_URL`, `ENABLE_UNIT_PAGE`, `ENABLE_NEW_VIDEO_UPLOAD_PAGE`, `ENABLE_TEAM_TYPE_SETTING`, `CALCULATOR_HELP_URL`, `ENABLE_GRADING_METHOD_IN_PROBLEMS`, `NOTIFICATION_FEEDBACK_URL`, `TERMS_OF_SERVICE_URL`, `PRIVACY_POLICY_URL`, `MARKETING_SITE_BASE_URL`, `LOGO_*`, `CREDENTIALS_BASE_URL`, `DISCOVERY_API_BASE_URL`, `ECOMMERCE_BASE_URL`, `ORDER_HISTORY_URL`, `PUBLISHER_BASE_URL`, `pluginSlots`.

Any other key: read with `getAuthoringConfig().KEY`, with an `unknown config key` marker.

### Names

Every name `@edx/frontend-platform` exports, by subpath, and what it becomes. "none" means frontend-base has no counterpart: the codemod leaves it, with a marker at each use. Checked against the root exports of `@openedx/frontend-base@2.0.0-alpha.24`.

| Subpath      | Legacy name                                                                                                                                                                                                                                                                                                                                                                                | frontend-base                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| (root)       | `APP_ANALYTICS_INITIALIZED`, `APP_AUTH_INITIALIZED`, `APP_CONFIG_INITIALIZED`, `APP_I18N_INITIALIZED`, `APP_INIT_ERROR`, `APP_LOGGING_INITIALIZED`, `APP_PUBSUB_INITIALIZED`, `APP_READY`, `APP_TOPIC`                                                                                                                                                                                     | none                                                                                    |
| (root)       | `ConfigDocument`, `ensureDefinedConfig`, `parseURL`                                                                                                                                                                                                                                                                                                                                        | none                                                                                    |
| (root)       | `getConfig`                                                                                                                                                                                                                                                                                                                                                                                | none: `getSiteConfig()` or `getAuthoringConfig()` per key (`config-reads`)              |
| (root)       | `setConfig`, `mergeConfig`                                                                                                                                                                                                                                                                                                                                                                 | none: `mergeSiteConfig()` or `mergeAppConfig()` in tests (`merge-config`)               |
| (root)       | `ensureConfig`                                                                                                                                                                                                                                                                                                                                                                             | none: deleted (`ensure-config`)                                                         |
| (root)       | `history`                                                                                                                                                                                                                                                                                                                                                                                  | none: use the router                                                                    |
| (root)       | `getPath`                                                                                                                                                                                                                                                                                                                                                                                  | none: in-app links are router paths                                                     |
| (root)       | `initialize`                                                                                                                                                                                                                                                                                                                                                                               | none (frontend-base's `initialize` is the shell's site bootstrap, a different function) |
| (root)       | `CONFIG_CHANGED`, `CONFIG_TOPIC`, `auth`, `camelCaseObject`, `convertKeyNames`, `getExternalLinkUrl`, `getQueryParameters`, `initError`, `initializeMockApp`, `mockMessages`, `modifyObjectKeys`, `publish`, `snakeCaseObject`, `subscribe`, `unsubscribe`                                                                                                                                 | same name                                                                               |
| `/analytics` | `configure`                                                                                                                                                                                                                                                                                                                                                                                | `configureAnalytics`                                                                    |
| `/analytics` | `MockAnalyticsService`, `SegmentAnalyticsService`, `getAnalyticsService`, `identifyAnonymousUser`, `identifyAuthenticatedUser`, `resetAnalyticsService`, `sendPageEvent`, `sendTrackEvent`, `sendTrackingLogEvent`                                                                                                                                                                         | same name                                                                               |
| `/auth`      | `configure`                                                                                                                                                                                                                                                                                                                                                                                | `configureAuth`                                                                         |
| `/auth`      | `AUTHENTICATED_USER_CHANGED`, `AUTHENTICATED_USER_TOPIC`, `AxiosJwtAuthService`, `MockAuthService`, `ensureAuthenticatedUser`, `fetchAuthenticatedUser`, `getAuthService`, `getAuthenticatedHttpClient`, `getAuthenticatedUser`, `getHttpClient`, `getLoginRedirectUrl`, `getLogoutRedirectUrl`, `hydrateAuthenticatedUser`, `redirectToLogin`, `redirectToLogout`, `setAuthenticatedUser` | same name                                                                               |
| `/config`    | `ConfigDocument`, `ensureConfig`, `getConfig`, `mergeConfig`, `setConfig`                                                                                                                                                                                                                                                                                                                  | none, as for the root                                                                   |
| `/config`    | `getExternalLinkUrl`                                                                                                                                                                                                                                                                                                                                                                       | same name                                                                               |
| `/i18n`      | `configure`                                                                                                                                                                                                                                                                                                                                                                                | `configureI18n`                                                                         |
| `/i18n`      | `getCountryList`, `getCountryMessages`, `getLanguageList`, `getLanguageMessages`, `injectIntl`, `intlShape`                                                                                                                                                                                                                                                                                | none                                                                                    |
| `/i18n`      | `FormattedDate`, `FormattedMessage`, `FormattedNumber`, `FormattedPlural`, `FormattedRelativeTime`, `FormattedTime`, `IntlConfig` (type), `IntlProvider`, `IntlShape` (type), `LOCALE_CHANGED`, `LOCALE_TOPIC`, `ResolvedIntlConfig` (type), `createIntl`, `defineMessages`, `getLocale`, `getMessages`, `getPrimaryLanguageSubtag`, `handleRtl`, `isRtl`, `mergeMessages`, `useIntl`      | same name                                                                               |
| `/logging`   | `configure`                                                                                                                                                                                                                                                                                                                                                                                | `configureLogging`                                                                      |
| `/logging`   | `MockLoggingService`, `NewRelicLoggingService`, `getLoggingService`, `logError`, `logInfo`, `resetLoggingService`                                                                                                                                                                                                                                                                          | same name                                                                               |
| `/react`     | `AppContext`                                                                                                                                                                                                                                                                                                                                                                               | none: read config with `getSiteConfig()` or `getAuthoringConfig()`                      |
| `/react`     | `AppProvider`                                                                                                                                                                                                                                                                                                                                                                              | `SiteProvider` (frontend-base's own `AppProvider` is a type, not this component)        |
| `/react`     | `useAppEvent`                                                                                                                                                                                                                                                                                                                                                                              | `useSiteEvent`                                                                          |
| `/react`     | `AuthenticatedPageRoute`, `ErrorBoundary`, `ErrorPage`, `LoginRedirect`, `PageWrap`                                                                                                                                                                                                                                                                                                        | same name                                                                               |
| `/testing`   | `initializeMockApp`, `mockMessages`                                                                                                                                                                                                                                                                                                                                                        | same name                                                                               |
| `/utils`     | `ensureDefinedConfig`, `getPath`, `parseURL`                                                                                                                                                                                                                                                                                                                                               | none                                                                                    |
| `/utils`     | `camelCaseObject`, `convertKeyNames`, `getQueryParameters`, `modifyObjectKeys`, `snakeCaseObject`                                                                                                                                                                                                                                                                                          | same name                                                                               |

A subpath not in this table (`@edx/frontend-platform/i18n/lib`, say) is looked up by name across all of them, except for the ambiguous `configure`. A name not in the table at all gets a marker.

## Tests

`test/fixtures/<name>.input.<ext>.txt` must become `<name>.output.<ext>.txt` after the transform and dprint, and the output must come back unchanged from a second run. The first line of each fixture says where the file is supposed to live (that decides the marker area and whether it counts as a test) and any options:

```js
// fixture: src/files-and-videos/videos-page/TranscriptSettings.tsx slotsRenamed
```

The fixtures end in `.txt` so the repository's type-checker, linter and formatter leave them alone, and the test files (`test/fixtures.ts`, `test/units.ts`, run by `node --test`) are not named `*.test.*` so the repository's Jest does not collect them. `UPDATE_FIXTURES=1 npm test` rewrites the expected outputs: review the diff before committing it.

## Known quirks

recast adds parentheses that are not needed in a few places when it reprints a statement in a file it changed: a function expression as an arrow function's body (`() => (function mock() {...})`), an `await` inside `??`, and an object literal cast with `as` in an arrow body. The code means the same and dprint accepts it.
