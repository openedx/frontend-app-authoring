5. Widgets, and what the package index exports
----------------------------------------------

Status
------

Accepted

Context
-------

In a frontend-base site, an app changes another app's pages by adding widgets
to its slots, and frontend-base's `ADR 0018`_ makes everything an app's package
exports part of its contract. Authoring is both kinds of app at once. It offers
slots on its own pages, and it fills slots, its own and the shell's: the Studio
header, the outline and unit sidebars' pages, the block editors, the course
apps' settings.

The things Authoring puts in slots are the same kind of thing a third party
would build: a sidebar page, an editor for a block type, a course app's
settings. Some of them may well end up maintained elsewhere. If Authoring's own
can only be built from its internals, nobody else's can be built at all, and
none of Authoring's can move out.

Before frontend-base, a plugin changed the outline sidebar's pages by wrapping
a React context (``OutlineSidebarPagesContext``) that held them. frontend-base
has no wrapping operation (its `ADR 0011`_): a slot's layout finds the widgets
it shows by ID.

Decision
--------

**1. A widget is a small app in a directory of its own.**

Each widget is ``src/widgets/<Name>/``: ``app.tsx`` exports an ``App`` with its
own app ID and its slot operations; ``index.ts`` exports the app, its widget
IDs and its types, and is the widget's whole public surface; then a README,
the tests, and the widget's own code. ``src/widgets/`` holds widgets and
nothing else. ``src/slots.tsx`` adds the widgets Authoring inserts by default
to ``authoringApp``.

**2. Every widget could be moved to another repository.**

A widget imports its own files relatively, and anything else from Authoring
only by a name that the package index (``src/index.ts``) exports, even while it
still imports it through ``@src``. It imports no other widget. Nothing outside
``src/widgets/`` imports a widget, but the lists of default apps and tests.
``src/widgets/widgetBoundary.test.ts`` checks these rules, with the TypeScript
compiler, over the files the package build compiles.

**3. The helpers widgets are built with are Authoring's, and exported.**

``xblockEditorApp()``, ``courseAppSettingsApp()``, ``sidebarPageOperations()``
and ``lazySidebarPage()``, ``AuthoringWidgetProviders`` and the ``ContextBar``
parts live outside ``src/widgets/``, next to what they serve, and the package
index exports them. Authoring's widgets are built with them, and so can a
widget of another package be.

**4. The package has two entry points.**

``@openedx/frontend-app-authoring`` exports the app and its routes, each slot's
props type, the helpers, and whatever Authoring's own widgets import. A name
belongs there only when a README under ``src/`` shows it, a known plugin uses
it, or a widget imports it. ``@openedx/frontend-app-authoring/widgets``
(``src/widgets/index.ts``) re-exports every widget's ``index.ts``, and nothing
else does. Slot IDs are written as strings, in READMEs and in widgets alike,
and are not exported. Neither are other apps' route roles: a widget that links
to another app writes its role itself.

**5. A widget's own data lives in that widget.**

Data, constants and hooks that only one widget has a use for (the video
editor's transcript hooks, the problem editor's type tables) live in the
widget, rather than being exported for it. What any widget of the same kind
would be built with stays in the package and is exported, even while only one
widget uses it, and so does what Authoring's own code shares with a widget.

**6. The sidebars' pages are widgets.**

The outline and unit sidebar slots have no default content. Each page is a
widget in the slot, and its widget options (``icon``, ``title`` and
``pageKey``) make it a page: the slot's layout shows the widgets that have an
``icon`` and a ``title``, as a rail of buttons and the selected page beside
it. Authoring's pages are added by ``src/widgets/OutlineSidebar/`` and
``src/widgets/UnitSidebar/``, so a site removes, replaces or renames a page by
its widget ID, and adds one with ``sidebarPageOperations()``.

Consequences
------------

The package index is long, and every name in it is a contract. A refactor
inside Authoring that renames or reshapes a name a widget imports is a breaking
change, which it would not be if the widget could reach the internals. The
index comment in ``src/index.ts`` and its grouping are what keep the list
readable.

Some code is copied rather than shared. A widget that needs a message another
feature defines keeps its own copy, with the same ID, so that translations
carry over; a few small helpers are copied for the same reason the index does
not grow for one widget.

Every site loads every default widget's ``app.tsx``, and Jest and an
un-tree-shaken bundle load every widget's ``index.ts`` through the widgets
entry point. So both stay light: components load with ``React.lazy``, in
chunks of their own. Nothing tests this. It is held by review and by the sizes
``npm run build:ci`` reports. The same goes for the layout, the ``exports``
field in ``package.json`` and the widgets entry point: only the import rules
have a test.

A widget's directory may import its own files through parent paths
(``../../hooks``), which the rest of ``src/`` avoids: an ``@src`` path to
itself would break once the widget moves.

The outline sidebar's pages context, and the unit sidebar's, are gone.
Plugins that wrapped them use the slots instead.

Alternatives turned down
------------------------

**Widget apps that only register.** The block editors' apps first stayed a few
lines each, with the editors' code left in ``src/editors/containers/``. Small,
but a widget could not leave the repository without taking that code apart from
the host's. So the code moved into the widgets' directories.

**Widgets grouped by kind, with an entry point each.** An earlier layout put
them in group directories (``src/widgets/chrome/header/``,
``src/widgets/bars/course/``) and exported each with a ``./widgets/*`` pattern
in ``package.json``. The pattern also resolved any path below a widget, and an
entry per widget is one more list to keep in step. A flat layout, named like
``src/slots/<Name>Slot/`` and like the widgets' IDs, and one entry point,
replaced it.

**Widgets exported from the main index.** That would mix Authoring's own API
with what each widget offers, and a widget's names would live in two places.

**Exported slot ID constants.** frontend-base's own docs write slot IDs as
strings, and a site config that writes them out needs nothing imported. The
constants stay, for the package's own code. Only the props types, which a
widget cannot write for itself, are exported.

**No rule on what a widget imports.** The ``@src`` alias resolves any file of
the package, so the type-check, the linter and the build all pass when a widget
reaches into Authoring's internals. Nothing would notice until the day the
widget moved.

**Structural tests for all of it.** Tests for the layout, the ``exports``
field, the widgets entry point and the light modules were written, and then cut
as superfluous. The import rules kept theirs, since nothing else catches a
broken one.

**Keeping the sidebar pages context.** It needed a wrapping operation that
frontend-base does not have, and a page in a context has no ID a site can
remove or replace it by.

References
----------

* `ADR 0011`_: Slot layouts instead of a wrapping operation (frontend-base)
* `ADR 0018`_: What counts as a breaking change for an app (frontend-base)
* ``src/index.ts``, ``src/widgets/index.ts`` and
  ``src/widgets/widgetBoundary.test.ts``
* The READMEs of the Outline Sidebar and Unit Sidebar slots, under
  ``src/slots/``

.. _ADR 0011: https://github.com/openedx/frontend-base/blob/main/docs/decisions/0011-no-slot-wrapping-operation.rst
.. _ADR 0018: https://github.com/openedx/frontend-base/blob/main/docs/decisions/0018-app-breaking-changes.rst
