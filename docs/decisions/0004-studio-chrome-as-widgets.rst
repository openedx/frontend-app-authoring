4. The Studio header, context bars and footer as widgets in the shell
---------------------------------------------------------------------

Status
------

Accepted

Context
-------

As a micro-frontend, this app drew Studio's header and footer itself: each page
rendered ``StudioHeader`` from ``@edx/frontend-component-header`` and the
Studio footer from ``@edx/frontend-component-footer``. The course and library
menus (Content, Settings, Tools) were part of that header.

In a frontend-base site, the shell owns one header and one footer for every
app. It hides them on the routes whose roles an app lists as chromeless, and it
offers slots in both for apps to fill. Authoring's pages share the site with
Learning, the Admin Console and others, so Studio cannot take the header over
for everyone. Its pages still need what the Studio header gave: the Studio
logo, a way between courses, libraries and taxonomies, search, and the course
or library being edited, with its menus.

Not every page that belongs in Studio is Authoring's. The Admin Console's
pages, for one, should look like Studio's without depending on this package.

Decision
--------

**1. The shell's header and footer stay. Studio's parts are widgets in their slots.**

``src/widgets/StudioHeader/`` replaces the shell's logo with Studio's, and adds
the Courses, Libraries, Taxonomies and Admin tabs, a search button, and the
shell's help button. ``src/widgets/StudioFooter/`` adds the help links behind
the footer's "Looking for help with Studio?" button, and the accessibility and
LMS links. Every tab and link is a widget with an ID of its own, so a site can
remove or move any of them. The user menu, the language menu and the
notifications bell are the shell's, untouched.

**2. A ``provides`` key says where the Studio chrome shows.**

Authoring defines ``org.openedx.frontend.provides.authoring.studioRoles.v1``,
whose value is a list of route roles. ``isStudioRoute()`` is true when any role
that any app lists under it is active, and every header and footer operation
has it as its condition. Authoring lists its own root role,
``org.openedx.frontend.role.authoring``. Another app puts its pages inside
Studio by listing its own roles under the key, written out as a string, with
nothing imported from Authoring. This is how the shell's header lets apps ask
for its course navigation bar (frontend-base's `ADR 0013`_).

The help button is the one exception: it keeps the shell's own condition, on
Authoring's root role, since every app adds its help button under the same
widget ID.

**3. The course and library bars are a second row, in the shell's slot for bars.**

``src/widgets/CourseBar/`` and ``src/widgets/LibraryBar/`` each add one widget
to ``org.openedx.frontend.slot.header.courseNavigationBar.v1``, the shell's
slot for bars under its header. The course bar shows where
``org.openedx.frontend.role.authoringCourse`` is active and neither the editor
nor the embed role is, and the library bar likewise. The bar names the course
(org, number, run and title) or the library, and holds its menus, with the
items, destinations and gating of the legacy header's.

The menus are widgets in a slot of the bar's own, and each menu's items are
the default content of a slot of the menu's own, so a site can add a menu or
an item. The bars are built from the ``ContextBar`` parts, which the package
exports, so another app can build a bar of the same kind.

**4. The widgets find their own data.**

They render outside Authoring's ``Main``, so each wraps itself in
``AuthoringWidgetProviders`` and reads the course or library ID from the route.
They call the same React Query hooks the pages call, and share their cache
entries.

Consequences
------------

Studio home lost its tab strip: ``/home`` is the Courses page and
``/libraries`` the Libraries page, and the header's tabs move between them.

The widgets' IDs, the ``provides`` key and its value's shape are part of the
app's contract, as frontend-base's `ADR 0018`_ defines it.

Authoring depends on the shell's slot and widget IDs, written as strings. If
the shell renames one, the widgets aimed at it stop showing, with no error. The
bar's slot is one the shell may rename, since its name says "course".

The shell's mobile layout does not show the header's primary links, so each
tab is registered twice, in the primary links and in the mobile menu, with a
widget ID for each.

The shell's link component marks a link current only on its exact address, and
a tab is current for a whole section. ``StudioTab`` does that, from the matched
routes' roles. The logo is a copy of the shell's, which the shell does not
export.

The bars are styled to stick to the top of the window, but cannot while the
shell wraps its header slots in a box that ends with the header. Until it
does, they scroll away, as the legacy header did. They publish their height as
``--authoring-context-bar-height`` only while they stick, so the sidebars that
stick under them follow.

Every site loads the widgets' apps. Their components load lazily, in chunks of
their own, so the site's first load carries only the apps.

The legacy footer's Terms of Service and Privacy Policy links and its
copyright line are not here: they belong in a site's footer, once, for every
app. The legacy footer's plugin slot is gone with it.

Alternatives turned down
------------------------

**A Studio header of Authoring's own**, in place of the shell's on Studio
routes, as the micro-frontend had. Its user menu, language menu, notifications
and the site's own changes to its header would have to be rebuilt and kept in
step with the shell's, and a user moving between Studio and another app would
see the header change under them.

**Conditions on Authoring's own roles.** Simpler, but then the only way for
another app's pages to get the Studio chrome would be for Authoring to know
about them. The ``provides`` key lets an app join by itself.

**The bars in the header's own slot.** They were first built in
``org.openedx.frontend.slot.header.main.v1``. A site that replaces the header
would lose them there, and it keeps the bars' slot.

**A widget ID for every menu item.** Each would be a permanent part of the
contract, and nobody has asked to remove one. A site can still add items, and
replace a whole menu.

**An always-visible "Studio help" column in the footer.** The shell's footer
has a panel that a button reveals, ported from the legacy Studio footer, and
Studio home's sidebar still tells users to click "Looking for help with
Studio". The help links went there.

References
----------

* `ADR 0013`_: App ``provides`` for inter-app configuration (frontend-base)
* `ADR 0018`_: What counts as a breaking change for an app (frontend-base)
* The READMEs of ``src/widgets/StudioHeader/``, ``src/widgets/StudioFooter/``,
  ``src/widgets/CourseBar/`` and ``src/widgets/LibraryBar/``

.. _ADR 0013: https://github.com/openedx/frontend-base/blob/main/docs/decisions/0013-app-provides-for-inter-app-configuration.rst
.. _ADR 0018: https://github.com/openedx/frontend-base/blob/main/docs/decisions/0018-app-breaking-changes.rst
