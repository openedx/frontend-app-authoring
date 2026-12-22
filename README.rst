frontend-app-authoring
######################

|license-badge| |status-badge| |codecov-badge|

Authoring is a `frontend-base`_ app: a library that a site plugs into the Open
edX frontend shell, not a standalone micro-frontend with its own webpack build.
Its package name is ``@openedx/frontend-app-authoring``.

.. _frontend-base: https://github.com/openedx/frontend-base


Purpose
*******

This implements most of the frontend for **Open edX Studio**, allowing authors to create and edit courses, libraries, and their learning components.

A few parts of Studio still default to the `"legacy" pages defined in edx-platform <https://github.com/openedx/edx-platform/tree/master/cms>`_, but those are rapidly being deprecated and replaced with the React- and Paragon-based pages defined here.


Getting Started
***************

Prerequisites
=============

A running Open edX instance serves Authoring's backend APIs, Studio's first of
all. `Tutor`_ in development mode is the usual choice, and
``site.config.dev.tsx`` already points at its default hostnames.

.. _Tutor: https://github.com/overhangio/tutor

Cloning and Startup
===================

1. Clone the repo:

   ``git clone https://github.com/openedx/frontend-app-authoring.git``

2. Use the version of Node specified in the ``.nvmrc`` file.

   Other major versions of Node *may* work, but they are unsupported. The
   ``.nvmrc`` file helps set the right version via
   `nvm <https://github.com/nvm-sh/nvm>`_.

3. Install npm dependencies:

   ``cd frontend-app-authoring && npm ci``

4. Start the dev server:

   ``npm run dev``

The dev server runs with ``PORT=2001 PUBLIC_PATH=/authoring`` (set in the
``dev`` script in ``package.json``), and serves Studio home at
`http://apps.local.openedx.io:2001/authoring/home <http://apps.local.openedx.io:2001/authoring/home>`_.
It uses the site defined in ``site.config.dev.tsx``: the shell, its header and
footer, and Authoring. The other apps the site links to (Learning, the Admin
Console, the learner dashboard, account and profile) are declared there as
external routes, at the addresses where Tutor's development frontend site
serves them.

Running Authoring in a Site
===========================

To work on Authoring together with the other apps of a site, run it inside
that site instead: a copy of `frontend-template-site`_, say, that lists
``@openedx/frontend-app-authoring`` in its dependencies and ``authoringApp`` in
its site config. Mount this checkout under the site's ``packages/`` directory
and start the site with ``npm run dev:packages``, as the site's README
describes. The site then builds this checkout and rebuilds it on every change.

.. _frontend-template-site: https://github.com/openedx/frontend-template-site

Local Development Against ``frontend-base``
===========================================

To develop this app and a local checkout of ``frontend-base`` together, use the
built-in npm workspace support:

.. code-block:: sh

    mkdir -p packages/frontend-base
    sudo mount --bind /path/to/frontend-base packages/frontend-base
    npm install
    npm run dev:packages

Bind mounts are used instead of symlinks because Node resolves symlinks to
their real paths, which breaks hoisted dependency resolution. When you are
done, unmount with ``sudo umount packages/frontend-base``.


Composing Authoring into a Site
*******************************

A site adds Authoring by importing ``authoringApp`` and listing it in its site
config's ``apps``, next to the shell, header and footer apps. Authoring puts
Studio's logo, tabs, search and context bars in the shell's header, and its
help links in the shell's footer. ``site.config.dev.tsx`` in this repository
is a complete example:

.. code-block:: tsx

    import { authoringApp } from '@openedx/frontend-app-authoring';

    const siteConfig: SiteConfig = {
      // ...
      apps: [
        shellApp,
        headerApp,
        footerApp,
        authoringApp,
      ],
    };

Sites that build their own route tree can use the exported ``authoringRoutes``
instead.

Routes and Roles
================

Authoring's pages sit under ``/authoring``: Studio home is
``/authoring/home``, a course's outline ``/authoring/course/<course key>``, and
so on. Other apps link to them by route role. A parent route's roles are also
active on its children. The roles are defined in ``src/constants.ts``:

.. list-table::
   :widths: 40 60
   :header-rows: 1

   * - Role
     - Routes
   * - ``org.openedx.frontend.role.authoring``
     - Every Authoring page.
   * - ``org.openedx.frontend.role.studioHome``
     - Studio home, the course list (``home``), and the course rerun page.
   * - ``org.openedx.frontend.role.courseAuthoring``
     - Studio home alone: the name the Admin Console links to it by, until it
       links by ``org.openedx.frontend.role.studioHome``.
   * - ``org.openedx.frontend.role.studioLibraries``
     - The library list (``libraries``), and the pages that create or migrate
       libraries.
   * - ``org.openedx.frontend.role.studioTaxonomies``
     - The taxonomy list (``taxonomies``).
   * - ``org.openedx.frontend.role.authoringCourse``
     - Every page of a course (``course/<course key>/...``).
   * - ``org.openedx.frontend.role.authoringLibrary``
     - Every page of a library (``library/<library key>/...``).
   * - ``org.openedx.frontend.role.authoringTaxonomy``
     - Every page of a taxonomy (``taxonomy/<taxonomy ID>/...``).
   * - ``org.openedx.frontend.role.authoringEditor``
     - The full-page block editors under a course, shown without the site's
       header and footer.
   * - ``org.openedx.frontend.role.authoringEmbed``
     - The pages legacy Studio loads in iframes (the component pickers, the
       library changes preview and the tags drawer), also without header and
       footer.

Authoring links to other apps the same way, by their roles: to a course in
Learning (``org.openedx.frontend.role.learningCourse``), and to the Admin
Console (``org.openedx.frontend.role.adminConsole``). A role resolves to an app
installed in the same site, or to an entry in the site config's
``externalRoutes``.

Another app can put its own pages inside Studio, with Studio's header tabs and
footer links, by listing its route roles under the ``provides`` key
``org.openedx.frontend.provides.authoring.studioRoles.v1``. The
`Studio Header README`_ shows how.

.. _Studio Header README: ./src/widgets/StudioHeader/README.md

Configuration
=============

Authoring is not configured by build-time environment variables any more. It
reads the site config's own fields (``cmsBaseUrl``, ``lmsBaseUrl``,
``siteName`` and the rest), and its own settings from app config. A site sets
those in ``commonAppConfig``, which applies to every app on the site, or in the
app's own ``config``, which wins:

.. code-block:: tsx

    apps: [
      // ...
      { ...authoringApp, config: { ENABLE_ACCESSIBILITY_PAGE: true } },
    ],

`docs/config.md`_ lists every key Authoring reads, with its type, default and
purpose, and says how the keys the LMS used to send through its MFE config API
arrive now.

.. _docs/config.md: ./docs/config.md


Slots, Widgets and Exports
**************************

Authoring offers slots that sites use to change its pages. `src/slots/README.md`_
lists them, and each has a README with its props and examples.

Authoring also ships widgets: small apps, each in a directory of its own under
``src/widgets/``, that put something in a slot. Most are inserted by default,
and a site removes or replaces any of them by its widget ID. Each has a README:

- In the shell's header and footer: the `Studio Header`_ (logo, tabs, search,
  help), the `Studio Footer`_ links, and the `Course Bar`_ and `Library Bar`_
  under the header.
- In Authoring's own slots: the pages of the `Outline Sidebar`_ and the
  `Unit Sidebar`_; the block editors, listed in the
  `XBlock Editor slot README`_; and the settings of the course apps on the
  Pages & Resources page, listed in the `Course App Settings slot README`_.

The package has two entry points. ``@openedx/frontend-app-authoring`` exports
the app, its routes, each slot's props type, the helpers a widget of another
package is built with (``xblockEditorApp``, ``courseAppSettingsApp``,
``sidebarPageOperations``, ``AuthoringWidgetProviders`` and the
``ContextBar`` parts), and whatever Authoring's own widgets import from the rest
of the package. ``@openedx/frontend-app-authoring/widgets`` exports each
widget's app, its IDs and its types. Everything either one exports is part of
the app's contract, as frontend-base's `ADR 0018`_ defines it. The reasons
for this layout are recorded in `docs/decisions/`_.

.. _src/slots/README.md: ./src/slots/README.md
.. _Studio Header: ./src/widgets/StudioHeader/README.md
.. _Studio Footer: ./src/widgets/StudioFooter/README.md
.. _Course Bar: ./src/widgets/CourseBar/README.md
.. _Library Bar: ./src/widgets/LibraryBar/README.md
.. _Outline Sidebar: ./src/widgets/OutlineSidebar/README.md
.. _Unit Sidebar: ./src/widgets/UnitSidebar/README.md
.. _XBlock Editor slot README: ./src/slots/XBlockEditorSlot/README.md
.. _Course App Settings slot README: ./src/slots/CourseAppSettingsSlot/README.md
.. _ADR 0018: https://github.com/openedx/frontend-base/blob/main/docs/decisions/0018-app-breaking-changes.rst
.. _docs/decisions/: ./docs/decisions/


Features
********

Feature: Pages and Resources Studio Tab
=======================================

Enables a "Pages & Resources" menu item in Studio, under the "Content" menu.

.. image:: ./docs/readme-images/feature-pages-resources.png

Requirements
------------

The following are requirements for this feature to function correctly:

* ``edx-platform`` Waffle flags:

  * ``discussions.pages_and_resources_mfe``: must be enabled for the set of users meant to access this feature.

* `frontend-app-learning <https://github.com/openedx/frontend-app-learning>`_: This MFE expects it to be the LMS frontend.  The `View Live` button links to it when it is an app of the same site, and is left out otherwise.
* `frontend-app-discussions <https://github.com/openedx/frontend-app-discussions/>`_: This is what the "Discussions" configuration provided by this feature actually configures.  Without it, discussion settings are ignored.

Configuration
-------------

The learner progress graph setting shows only when the app config key
``ENABLE_PROGRESS_GRAPH_SETTINGS`` is on. See `docs/config.md`_.

Feature Description
-------------------

Clicking on the "Pages & Resources" menu item takes the user to the course's
``pages-and-resources`` page (``/authoring/course/<course key>/pages-and-resources``).

For a particular course, this page allows one to:

* Configure the course's discussions. This includes:

  * Enabling/disabling the feature entirely
  * Picking a discussion provider (the Open edX forum or an LTI tool), while
    showing a comparison matrix between them
  * Configuring the selected provider

* Enable/Disable learner progress
* Enable/Disable learner notes
* Enable/Disable the learner wiki
* Enable/Disable the LMS calculator
* Configure the other course apps the backend lists
* Go to the course's textbooks and custom pages

Each course app's settings are a widget in the Course App Settings slot: see
its `README <./src/slots/CourseAppSettingsSlot/README.md>`__.

Feature: New React XBlock Editors
=================================

.. image:: ./docs/readme-images/feature-problem-editor.png

New React editors for the HTML, Problem, Video, PDF and Games XBlocks are provided here and are rendered by this app instead of by the XBlock's authoring view. Each is a widget in the XBlock Editor slot: see its `README <./src/slots/XBlockEditorSlot/README.md>`__.

Configuration
-------------

The rich text editor is `TinyMCE <https://www.tiny.cloud/>`_ (the open source, GPL-licensed version). Operators who have
licensed premium TinyMCE plugins such as the Accessibility Checker (``a11ychecker``) or PowerPaste (``powerpaste``) can
load them with three app config keys: ``TINYMCE_LICENSE_KEY``, ``TINYMCE_EXTERNAL_PLUGINS`` (each plugin's name, mapped
to the absolute URL of its ``plugin.min.js``) and ``TINYMCE_PLUGIN_OPTIONS``. The plugins are loaded into every editor;
``a11ychecker`` additionally gets its toolbar button, and ``powerpaste`` gets sensible defaults. `docs/config.md`_ has
the details. In the site config:

.. code-block:: tsx

    apps: [
      // ...
      {
        ...authoringApp,
        config: {
          TINYMCE_LICENSE_KEY: 'your-license-key',
          TINYMCE_EXTERNAL_PLUGINS: {
            a11ychecker: 'https://cdn.example.com/tinymce/plugins/a11ychecker/plugin.min.js',
            powerpaste: 'https://cdn.example.com/tinymce/plugins/powerpaste/plugin.min.js',
          },
          TINYMCE_PLUGIN_OPTIONS: {
            powerpaste_word_import: 'clean',
          },
        },
      },
    ],

Feature: New Proctoring Exams View
==================================

.. image:: ./docs/readme-images/feature-proctored-exams.png

Feature Description
-------------------

The proctored exam settings are the settings of the ``proctoring`` course app, on the course's Pages & Resources page. There, one can:

* Enable proctored exams for the course
* Allow opting out of proctored exams
* Select a proctoring provider

Configuration
-------------

With the app config key ``EXAMS_BASE_URL`` set to the URL of an `edx-exams <https://github.com/edx/edx-exams>`_ deployment, whose API the browser can reach, the settings also read and save the course's configuration there, and offer its LTI providers where the platform allows external ones. See the `Proctoring course app's README <./src/widgets/ProctoringCourseApp/README.md>`__.

Feature: Advanced Settings
==========================

.. image:: ./docs/readme-images/feature-advanced-settings.png

In Studio, the "Advanced Settings" page for each enabled course will now be served by this frontend, instead of the UI built into edx-platform. The advanced settings page holds many different settings for the course, such as what features or XBlocks are enabled.

Feature: Files & Uploads
==========================

.. image:: ./docs/readme-images/feature-files-uploads.png

In Studio, the "Files & Uploads" page for each enabled course will now be served by this frontend, instead of the UI built into edx-platform. This page allows managing static asset files like PDFs, images, etc. used for the course.

Feature: Course Updates
==========================

.. image:: ./docs/readme-images/feature-course-updates.png

Feature: Import/Export Pages
============================

.. image:: ./docs/readme-images/feature-export.png

Feature: Tagging/Taxonomy Pages
================================

.. image:: ./docs/readme-images/feature-tagging-taxonomy-pages.png

Configuration
-------------

The taxonomy pages and content tagging show while the app config key ``ENABLE_TAGGING_TAXONOMY_PAGES`` is on, which it
is by default. See `docs/config.md`_.

Feature: Libraries
==================

The Libraries tab, the library list and the library pages are for content libraries v2.

Requirements
------------

Studio must have libraries v2 enabled, which takes all three of:

* The ``ENABLE_CONTENT_LIBRARIES`` setting on (the default).
* Meilisearch, with the ``MEILISEARCH_ENABLED`` Django setting on: the `meilisearch plugin`_ sets it up.
* The ``edx-platform`` Waffle flag ``contentstore.new_studio_mfe.disable_new_libraries`` off.

Otherwise the Libraries tab is hidden, and the library list sends the user to Studio home.

.. _meilisearch plugin: https://github.com/open-craft/tutor-contrib-meilisearch


Legacy Studio
*************

If you would like to use legacy studio for certain features, you can set the following waffle flags in ``edx-platform``:

* ``legacy_studio.course_outline``: loads the legacy course outline
* ``legacy_studio.exam_settings``: loads the legacy Exam Settings
* ``legacy_studio.pdf_editor``: loads the PDF XBlock's own editor when editing a PDF block


Developing
**********

Project Structure
=================

The layout follows the standard `frontend-base app layout`_:

- ``src/app.ts``: the app definition imported by ``site.config.*.tsx``.
- ``src/constants.ts``: the app's ``appId`` and route roles, and the roles of
  the other apps it links to.
- ``src/index.ts``: the package's public exports.
- ``src/routes.tsx``: the app's routes. Every page loads lazily, in a chunk of
  its own area.
- ``src/Main.tsx``: the root component for the app's routes.
- ``src/slots.tsx``: the slot operations this app adds to a site: those of the
  widgets it inserts by default.
- ``src/provides.ts``: what this app declares to other apps through
  ``provides``.
- ``src/slots/``: the slots this app offers.
- ``src/widgets/``: the widgets this app ships, and ``src/widgets/index.ts``,
  the ``widgets`` entry point.
- ``src/style.scss``: the app's styles.

And a few of Authoring's own:

- ``src/config.ts``: the app config keys, their defaults, and
  ``getAuthoringConfig()`` and ``useAuthoringConfig()`` to read them.
  ``docs/config.md`` documents them, and a test holds the two together.
- ``src/paths.ts``: ``getAuthoringPath()``, which builds the router path of an
  Authoring page, wherever a site mounts the routes.
- ``src/queryClient.ts``: ``authoringKey()``, which starts every React Query
  key with the app ID, and Authoring's query defaults.
- ``src/editors/``: what Authoring's block editors are built with.

Everything else under ``src/`` is organized by feature, following the ADR
`Feature-based Application Organization`_.

.. _frontend-base app layout: https://github.com/openedx/frontend-base/blob/main/docs/how_tos/migrate-frontend-app.md#src-file-structure
.. _Feature-based Application Organization: ./docs/decisions/0002-feature-based-application-organization.rst

Lint, Types and Tests
=====================

``npm run lint`` checks the code with ``dprint``, ``oxlint`` and
``stylelint``, and ``npm run lint:fix`` fixes what it can. ``npm run types``
type-checks the code, and ``npm run test`` runs the test suite.
``make validate`` runs all of them and both builds, as CI does.

Build Process Notes
===================

``npm run build`` compiles the library into ``dist/`` with ``tsc`` and
``tsc-alias``, and copies the SCSS and asset files across. This is what a site
consumes.

``npm run build:ci`` runs ``openedx build`` against ``site.config.ci.tsx``, so
webpack goes through the whole app. It catches problems, such as broken
lazy-loaded imports or stylesheets, that ``tsc`` and Jest do not.

Internationalization
====================

``npm run i18n_extract`` extracts the app's messages, and
``make pull_translations`` pulls the translated messages with ``atlas``. See
the `frontend-base i18n how-to`_ for the rest.

.. _frontend-base i18n how-to: https://github.com/openedx/frontend-base/blob/main/docs/how_tos/i18n.rst


Deploying
*********

Authoring has no production build of its own. A site installs the package and
builds it together with the shell and its other apps, so Authoring is deployed
by deploying a site that includes it.


Getting Help
************

If you're having trouble, we have discussion forums at
https://discuss.openedx.org where you can connect with others in the community.

Our real-time conversations are on Slack. You can request a `Slack
invitation`_, then join our `community Slack workspace`_.  Because this is a
frontend repository, the best place to discuss it would be in the `#wg-frontend
channel`_.

For anything non-trivial, the best path is to open an issue in this repository
with as many details about the issue you are facing as you can provide.

https://github.com/openedx/frontend-app-authoring/issues

For more information about these options, see the `Getting Help`_ page.

.. _Slack invitation: https://openedx.org/slack
.. _community Slack workspace: https://openedx.slack.com/
.. _#wg-frontend channel: https://openedx.slack.com/archives/C04BM6YC7A6
.. _Getting Help: https://openedx.org/community/connect


License
*******

The code in this repository is licensed under the AGPLv3 unless otherwise
noted.

Please see `LICENSE <LICENSE>`_ for details.


Contributing
************

Contributions are very welcome.  Please read `How To Contribute`_ for details.

.. _How To Contribute: https://openedx.org/r/how-to-contribute

This project is currently accepting all types of contributions, bug fixes,
security fixes, maintenance work, or new features.  However, please make sure
to have a discussion about your new feature idea with the maintainers prior to
beginning development to maximize the chances of your change being accepted.
You can start a conversation by creating a new issue on this repo summarizing
your idea.

AI Contribution Policy
**********************

Note that contributions are expected to follow the Open edX `AI Contribution Policy`_.

.. _AI Contribution Policy: https://github.com/openedx/.github/blob/master/AI_POLICY.md


The Open edX Code of Conduct
****************************

All community members are expected to follow the `Open edX Code of Conduct`_.

.. _Open edX Code of Conduct: https://openedx.org/code-of-conduct/

People
******

The assigned maintainers for this component and other project details may be
found in `Backstage`_. Backstage pulls this data from the ``catalog-info.yaml``
file in this repo.

.. _Backstage: https://open-edx-backstage.herokuapp.com/catalog/default/component/frontend-app-authoring


Reporting Security Issues
*************************

Please do not report security issues in public, and email security@openedx.org instead.

.. |license-badge| image:: https://img.shields.io/github/license/openedx/frontend-app-course-authoring.svg
    :target: https://github.com/openedx/frontend-app-course-authoring/blob/master/LICENSE
    :alt: License

.. |status-badge| image:: https://img.shields.io/badge/Status-Maintained-brightgreen

.. |codecov-badge| image:: https://codecov.io/github/openedx/frontend-app-course-authoring/coverage.svg?branch=master
    :target: https://codecov.io/github/openedx/frontend-app-course-authoring?branch=master
    :alt: Codecov
