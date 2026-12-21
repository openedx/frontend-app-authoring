7. Course app settings as widgets in a Course App Settings slot
---------------------------------------------------------------

Status
------

Accepted

Context
-------

The Pages & Resources page lists the course apps the backend sends for a
course (the calculator, notes, the wiki, proctoring, discussions, and so on),
one card each. A card's settings button opens that course app's settings, at
``pages-and-resources/<course app ID>/settings`` under the course.

As a micro-frontend, the app loaded those settings with a templated dynamic
import, ``@openedx-plugins/course-app-<course app ID>/Settings``, from one local
package per course app under ``plugins/course-apps/``, each a ``file:``
dependency in ``package.json`` that webpack bundled with the app. The settings
button showed whenever the backend allowed the course app to be configured or
enabled, whether or not there were settings to load, and an ID with no package
led to an error alert. The discussions' settings were different again: a
wizard on three routes of their own under the page, which the host knew by
name.

In a frontend-base site, Authoring is a package that the site installs and
bundles. A templated import of other packages by name would make the site
install every one of them, and still give it no way to remove a course app's
settings, or add its own, short of changing Authoring's dependencies. The need
is the block editors' (ADR 6): a site should be able to remove a built-in
course app's settings, and a third party to ship settings for a course app of
its own, without changing Authoring.

Decision
--------

**1. One slot holds a course app's settings.**

``org.openedx.frontend.slot.authoring.courseAppSettings.v1`` renders on the
same route as before, ``pages-and-resources/<course app ID>/settings``, so no
link changed. Every widget in it gets ``courseAppId`` (the course app's ID, as
the backend sends it), ``courseId`` and ``onClose``, which goes back to the Pages &
Resources page through the router. The slot renders inside the page, so a
widget can read the course's context and the page's. Its default content is the
alert that the settings could not be loaded.

**2. A widget's role says which course app's settings it holds.**

As for the block editors (ADR 6), a settings widget's role is
``org.openedx.frontend.role.authoring.courseAppSettings.<course app ID>``,
built by the exported ``courseAppSettingsRole(courseAppId)``. The slot's layout
shows the widget with the role for the slot's course app, and the default
content when there is none. When several widgets have the role, it shows the
last: a site's operations come after its apps', so a site that appends settings
with a built-in course app's role takes the course app over. A site that
replaces a built-in course app's settings gives the replacement the same role.

**3. The settings button shows only where there are settings.**

A course app has settings only while a widget with its role is in the slot
(``useCourseAppSettings()``), and its card shows the settings button only then.
So a ``REMOVE`` of the widget takes the button away too. The textbooks and
custom pages keep their links to their own pages.

**4. Each built-in course app's settings are a widget.**

Twelve widgets, ``src/widgets/<Name>CourseApp/``, each built with
``courseAppSettingsApp()`` and holding its settings' code under ``settings/``.
Ten are inserted by default. The Learning Assistant's and the Xpert unit
summaries' ship but are not inserted, since not every Open edX instance has
those course apps: a site that does adds them to its site config.

**5. The discussions' settings are one widget, like the others.**

``src/widgets/DiscussionsCourseApp/`` holds the whole wizard, for every
discussion provider, on the slot's route. The step is in the address: the
``provider`` search param names the provider whose form shows, and without it
the list of providers shows. The widget adds no routes and reads no route
params. The old addresses (``discussion`` and
``discussion/configure/<provider>``) redirect to the new ones, replacing the
history entry. Apart from those redirects, nothing in the host names
``discussion`` any more.

**6. The settings toolkit is exported.**

``courseAppSettingsApp()``, the slot's props type, and what the settings are
built with (``AppSettingsModal``, ``useAppSetting()``,
``useUpdateCourseAdvancedSettings()``, ``PagesAndResourcesContext``, the form
parts and the alerts) are exported from the package index, by the rule of
ADR 5.

Consequences
------------

On a site that does not add the Learning Assistant's or the Xpert unit
summaries' app, those course apps' cards have no settings button, where the
micro-frontend had one.

A course app the backend sends but nobody provides settings for shows no
settings button, rather than one that leads to an error. A direct visit to its
settings route still shows the alert.

The slot, its props, the course app roles the layout recognizes, the twelve
widget IDs and the settings toolkit's names are part of the app's contract
(frontend-base's `ADR 0018`_).

``onClose`` is the only callback. The settings save and stay open, or close,
by themselves, and nothing outside needs to hear about a save: the page's list
refreshes through the query cache. The Xpert unit summaries' settings close by
themselves without calling it.

Each course app's settings load lazily, in a chunk of their own
(``authoring-course-app-<course app ID>``). A chunk that fails to load logs the
error, shows the slot's alert, and is tried again the next time the settings
open.

A site can replace the discussions' settings only as a whole, for every
provider. Replacing one provider's form while keeping the provider list would
need a second contract, from provider to form, owned by whoever hosts the
list. Nobody has asked for it.

Alternatives turned down
------------------------

**Keeping the dynamic import.** Every site would have to install every course
app's package, and a site still could not remove a course app's settings or
add its own.

**A** ``provides`` **map from course app ID to widget ID.** As for the block
editors, it would be a second source of truth beside the slot, and replacing a
course app's settings would take two changes.

**The editors' two callbacks**, ``onCancel`` and ``onSave``. Settings are not
an editor with one Save: they save in place, and nobody outside listens.

**Keeping the settings button whenever the backend allows configuring.** It
would keep leading to an error for every course app without settings, which
now includes the two that are not inserted by default.

**Discussions as the host's own routes.** They would have stayed the one
course app a site could not remove or replace, and the host would have kept a
special case for it.

**An embedded router for the discussions wizard**, as
``frontend-app-discussions`` uses to run inside Learning's sidebar. It exists
to keep a whole app's navigation out of the address, with no history. Here the
two steps should be in the address, so that Back, Forward, a reload and a link
all work, and a search param does that on the slot's own route.

**A widget per discussion provider.** The providers are all settings of the
one ``discussion`` course app, saved through one endpoint, and nobody needs to
replace one of them alone.

References
----------

* ADR 5: Widgets, and what the package index exports
* ADR 6: Block editors as widgets in an XBlock Editor slot
* `ADR 0018`_: What counts as a breaking change for an app (frontend-base)
* The READMEs of ``src/slots/CourseAppSettingsSlot/``,
  ``src/widgets/CalculatorCourseApp/`` and ``src/widgets/DiscussionsCourseApp/``

.. _ADR 0018: https://github.com/openedx/frontend-base/blob/main/docs/decisions/0018-app-breaking-changes.rst
