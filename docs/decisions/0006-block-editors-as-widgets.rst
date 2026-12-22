6. Block editors as widgets in an XBlock Editor slot
----------------------------------------------------

Status
------

Accepted

Context
-------

Authoring has its own editors for some block types: text (``html``), problem,
video, PDF and games, plus the video upload and video gallery steps of the
video flow. For any other block type, it shows the block's own editor, its
``studio_view``, in an iframe.

As a micro-frontend, the app picked an editor from a map in
``src/editors/supportedEditors.ts``, from block type to component, and the
same map answered "does Authoring edit this type?" for the unit page and the
add flows. A second list said which editors need the block to exist before
they open. Adding an editor meant changing that file, and a site could not
remove one, or bring its own, without a fork. The callbacks were uneven too:
the host passed ``onClose``, called on cancel only sometimes, and
``returnFunction``, a function that returned the function to call after a
save, and some editors navigated away by themselves to close.

In a frontend-base site, a slot is the place for "something a site may remove,
replace or add to", and a widget's role is how a slot's layout recognizes it
(``byRole()``, frontend-base's `ADR 0011`_).

Decision
--------

**1. One slot holds the editor.**

``org.openedx.frontend.slot.authoring.xblockEditor.v1`` holds a block's editor
wherever Authoring opens one: the unit page, the library, the custom pages and
the standalone editor route. ``EditorPage`` is its host, with the props it
always had, so no caller changed how it opens an editor. It provides the editor
context, an error boundary and the images the editor uploads on Save, then
renders the slot.

**2. Every editor gets the same props, and never closes itself.**

The slot's props are ``blockType``, ``blockId`` (empty to create a block),
``learningContextId``, ``extraProps`` (hints from whoever opened the editor),
``onCancel`` and ``onSave``. The host always passes both callbacks: where the
caller gives none, they go back to where the editor was opened from, through
the router when that is a page of this app, in a full page load when it is
legacy Studio's. The frame editors share, ``EditorContainer``, takes the same
two callbacks, plus ``save`` for an editor that persists its content itself.

**3. A widget's role says which block type it edits.**

An editor widget's role is
``org.openedx.frontend.role.authoring.xblockEditor.<block type>``, built by the
exported ``xblockEditorRole(blockType)``. The slot's layout shows the widget
with the role for the slot's block type, and the default content, the
``studio_view`` iframe, when there is none. When several widgets have the role,
it shows the last: a site's operations come after its apps', so a site that
appends an editor with a built-in editor's role takes the block type over. A
site that replaces a built-in editor gives the replacement the same role.

``needsExistingBlock: true``, in the widget's options, says the block must
exist before the editor opens.

A block type has an editor only while a widget with its role is in the slot
(``useXBlockEditors()``, which reads the slot's widgets and their options from
outside it). So a ``REMOVE`` of the widget is all a site needs: the unit page
and the add flows then treat the type as legacy Studio's again.

**4. Each built-in editor is a widget, and owns its code.**

``src/widgets/TextEditor/``, ``ProblemEditor/``, ``VideoEditor/`` (with the
gallery), ``VideoUploadEditor/``, ``PdfEditor/`` and ``GamesEditor/`` are each
a small app built with ``xblockEditorApp()``, inserted by default, with the
editor's code (its components, and the data and constants only it uses) in the
widget's own directory. Each editor loads lazily, in a chunk of its own.

**5. The host keeps the editor toolkit.**

What every editor is built with stays in ``src/editors/``, and the package
index exports it: ``EditorPage``, the ``EditorContainer`` frame,
``useEditorContext()``, the shared form parts and the TinyMCE widget, the
editor data hooks, and ``xblockEditorApp()``. The games editor is the worked
example of an editor for a block type Authoring's save knows nothing about.

**6. The PDF opt-out stays in the host.**

A course can switch off the PDF editor for the block's own, with a waffle
flag. ``src/editors/editorOptOuts.ts`` keeps that, by block type, and it
applies to whichever app provides the PDF editor.

Consequences
------------

The outline and unit pages no longer load TinyMCE and the editors up front:
each editor's chunk loads when it first opens.

The slot ID, its props, the editor roles the layout recognizes, the
``needsExistingBlock`` option, and each editor's widget ID are part of the
app's contract (frontend-base's
`ADR 0018`_), as are the toolkit's exported names. A third-party editor builds
on the toolkit, so changing it is a breaking change.

``video_upload`` and ``video_gallery`` are not block types, but steps of the
video flow. They go through the slot like the blocks, so that the video
selector route shows the gallery without importing the video editor's widget.

The PDF opt-out names a waffle flag in the host, which a widget's role or
options cannot express. Another opt-out of the same kind goes in the same
place.

An editor widget's role becomes one of the site's active roles while the
editor shows, as any rendered widget's does. A slot operation elsewhere could
be conditioned on it.

Studio still sends some block types to this app's editor itself (``html``,
``problem``, ``video``, and ``pdf`` where the course uses the new PDF editor).
With that type's widget removed, the unit page opens the default content in
this app's modal for those, rather than legacy Studio's.

Alternatives turned down
------------------------

**Keeping the map.** It is the smallest change, but it leaves the editors
closed to sites and third parties, which is what this decision is for.

**Keeping** ``onClose`` **and** ``returnFunction``. Every editor would have
carried the old pair's corner cases into a public contract. The two callbacks
replace them, and each caller of ``EditorPage`` keeps what it did on Save and
on Cancel.

**A** ``provides`` **map from block type to widget ID.** It is a second source
of truth beside the slot: replacing an editor would take a slot operation and
a ``provides`` entry, and every lookup would have to check the named widget is
still in the slot.

**The PDF opt-out as a widget option.** It would put a waffle flag's name into
the contract, and the flag is Studio's switch for "do not use a built-in
editor for this type", whichever widget edits it.

**The editors' code left where it was**, under ``src/editors/containers/``,
with the widget apps only registering it. A widget could then not be moved out
of the repository: see ADR 5.

References
----------

* `ADR 0011`_: Slot layouts instead of a wrapping operation (frontend-base)
* `ADR 0018`_: What counts as a breaking change for an app (frontend-base)
* ADR 5: Widgets, and what the package index exports
* The READMEs of ``src/slots/XBlockEditorSlot/`` and
  ``src/widgets/GamesEditor/``

.. _ADR 0011: https://github.com/openedx/frontend-base/blob/main/docs/decisions/0011-no-slot-wrapping-operation.rst
.. _ADR 0018: https://github.com/openedx/frontend-base/blob/main/docs/decisions/0018-app-breaking-changes.rst
