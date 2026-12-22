# AGENTS.md

Guidance for AI coding agents working in **frontend-app-authoring**, the React/Paragon
frontend for Open edX Studio (course and library authoring). Human contributors should
also read the `README.rst` and [How To Contribute](https://openedx.org/r/how-to-contribute).

This is a [frontend-base](https://github.com/openedx/frontend-base) app: a package that a site installs next to
the shell and other apps, not a standalone micro-frontend. It contributes routes, slots and widgets to the site.

## Setup & commands

- Use the Node version in `.nvmrc` (currently 24). Install with `npm ci`.
- `npm run dev`: run a dev site with Authoring in it, from `site.config.dev.tsx` (needs a running Open edX backend, e.g. Tutor; see `README.rst`).
- `npm test`: run Jest with coverage. For a single file: `npm test -- path/to/file.test.tsx`.
- `npm run types`: TypeScript type-check (`tsc --noEmit`).
- `npm run lint`: dprint + oxlint + stylelint. `npm run lint:fix` auto-fixes most issues.
- `npm run build`: build the package into `dist/` (`tsc` and `tsc-alias`).
- `npm run build:ci`: bundle a whole site from `site.config.ci.tsx`, the only check that compiles the stylesheets and resolves lazy imports.
- `make validate`: the full CI gate (lint, types, tests, both builds, and i18n/lockfile checks). Run before declaring work done.

Always run `npm run lint` and `npm run types` (and relevant tests) after changing code, and fix what they report.

## Layout

- `src/app.ts` is the app a site lists in its config. `src/routes.tsx` holds the whole route tree, every page loaded lazily. Authoring's routes sit under `/authoring`.
- `src/index.ts` is the package's public API: everything exported there is a contract, so add a name only when a README, a known plugin or a widget needs it.
- `src/slots/` holds the slots Authoring offers, one directory each, with a README. `src/widgets/` holds widgets only: each is a small app in a directory of its own, exported from `src/widgets/index.ts`. A widget imports its own files relatively, and anything else from Authoring only by a name `src/index.ts` exports (`src/widgets/widgetBoundary.test.ts` checks it). See the ADRs in [docs/decisions/](docs/decisions/).
- Config: read app config with `getAuthoringConfig()` or `useAuthoringConfig()` from `src/config.ts`, and site config fields (`cmsBaseUrl`, `lmsBaseUrl`, `siteName`, ...) with `getSiteConfig()`. A new key goes in `src/config.ts` and [docs/config.md](docs/config.md) together. No `process.env`, but for `NODE_ENV`.

## Conventions

This codebase is actively migrating away from older patterns. Follow the new ones, and prefer
improving code you touch over matching nearby legacy style.

- **TypeScript first.** Write new files as `.ts`/`.tsx`. Avoid `propTypes` and `defaultProps` in new or modified code.
- **Imports.** Use the `@src` alias instead of deep relative paths, e.g. `import { initializeMocks } from '@src/testUtils';` (not `'../../../testUtils'`). Two exceptions: inside a dynamic `import()` the path is relative (the package build does not rewrite the alias there), and a widget imports its own files relatively.
- **Data fetching.** Use React Query for REST APIs. Put hooks in a feature's `data/apiHooks.ts`, and build every query key with `authoringKey()` from `src/queryClient.ts`. See [docs/decisions/0003-react-query.rst](docs/decisions/0003-react-query.rst) for the conventions.
- **React Router** Links and navigation are handled using React Router. A link to an Authoring page is built with `getAuthoringPath()` from `src/paths.ts`; a link to another app resolves that app's route role.
- **State.** There is no Redux store, and none should be added. Server data lives in React Query. Share other state with React Context, or keep it local.
- **Feature-based structure.** Code is organized by feature/module, not by type. Keep a feature's view components and its `data/` directory together, expose a public interface, and don't import from a feature's internals or its parents. See [docs/decisions/0002-feature-based-application-organization.rst](docs/decisions/0002-feature-based-application-organization.rst).
- **i18n.** All user-facing strings go in a `messages.ts` file, defined with `defineMessages` from `@openedx/frontend-base`, and every message needs a `description` for translators. See [docs/how_tos/i18n.rst](docs/how_tos/i18n.rst). Do not hand-edit `src/i18n/messages/`.
- **Formatting.** dprint enforces single quotes in TS (double in JSX), semicolons, 2-space indent, 120-col width. Let `npm run lint:fix` handle it rather than formatting by hand.
- **Linting** Despite some leftover references to eslint and eslint directives in the code, this repo is now using oxlint as its linter. Do not run eslint.

## Testing

- Use [`src/testUtils.tsx`](src/testUtils.tsx), especially `initializeMocks(...)` and the custom `render()`, to set up providers, the API mock, and routing. Don't reinvent test scaffolding.
- Test site config is `site.config.test.tsx`. To change a value in a test, use `mergeSiteConfig()` or `mergeAppConfig()`; do not mock `getSiteConfig` or `getAppConfig`.
- Prefer `user-event` over `fireEvent`
- Selectors and queries in tests should follow the React Testing Library [Guiding Principles](https://testing-library.com/docs/guiding-principles/) and [query priority guidelines](https://testing-library.com/docs/queries/about#priority). In particular, prefer `getByRole` (e.g. `getByRole('button', {name: /submit/i})`), `getByLabelText`, `getByPlaceholderText`, `getByText`, and `getByDisplayValue` over non-user-visible selectors like `getByTestId`.
- Mock HTTP with the provided axios mock adapter; assert on user-visible behavior via Testing Library queries.
- New code is expected to be covered (see `codecov.yml`).

## Architecture decisions

- Document non-trivial design decisions in the repo (docstrings or an ADR under
  [docs/decisions/](docs/decisions/)), per
  [OEP-19](https://open-edx-proposals.readthedocs.io/en/latest/oep-0019-bp-developer-documentation.html).

## Commits & pull requests

- Commit messages must follow **Conventional Commits** (`feat:`, `fix:`, `chore:`, `refactor:`, …); this is enforced by commitlint in CI.
