3. React Query and Context instead of Redux
-------------------------------------------

Status
------

Accepted

Context
-------

OEP-67 recommends `React Query`_ for loading and changing data, and React state
and context for everything else. It no longer recommends Redux.

This app grew up on Redux, with one store for the course authoring pages and a
second for the block editors. Neither state tree was documented or typed, and
many small bugs came from different parts of the code disagreeing about what
the store held. So this app does not just stop adding to Redux: it removes it.

This ADR records how React Query and Context are used here.

.. _React Query: https://tanstack.com/query/latest/docs/framework/react/overview

Decision
--------

**1. Data from the server lives in React Query, and nowhere else.**

A server resource is never copied into a context, a reducer, or component
state. Components that need it call the hook that owns it.

**2. A feature's data layer is two files.**

``data/api.ts`` holds typed, plain async functions, one per endpoint, and
exports their request and response types. ``data/apiHooks.ts`` holds every
``useQuery`` and ``useMutation``. Nothing else in the feature calls the API.

A feature's public data interface is the hooks it exports.

**3. Query keys come from a factory.**

Each feature exports a ``<feature>QueryKeys`` object with an ``all`` root and
helpers that narrow it. Keys are never written out by hand at the call site.

A mutation leaves the cache correct. By default it invalidates through the
factory in ``onSuccess``. It may write to the cache instead when the request or
response fully determines the new state and a refetch would be expensive, and
the hook says why in a comment.

**4. Every query says how it goes stale.**

The default ``staleTime`` is one hour, so a query is not refetched just because
a page was opened again. Whoever adds a query also decides which mutations
invalidate or update it.

**5. Saving feedback comes from the mutation.**

Use ``useSavingMutation`` from ``src/generic/data/apiHooks.ts`` for the
"Saving" toast, and the mutation's own ``isPending`` and ``isError`` for
anything the component shows. There are no ``savingStatus`` or
``loadingStatus`` fields.

**6. State that is not server data lives in React.**

Open modals, selections, filters and unsaved form values go in ``useState``, in
the URL, or in a feature's Context when several components share them. Form
state too large for ``useState`` uses ``useReducer`` inside that Context.

**7. Uploads keep their own controller.**

React Query does not model progress or cancellation well. An upload keeps its
``AbortController`` and progress in a small Context, and uses ``useMutation``
only for the request.

**8. Tests go through the real hooks.**

Tests use ``initializeMocks()`` and ``render()`` from ``src/testUtils.tsx``,
mock the HTTP layer with ``axios-mock-adapter``, and assert on what the user
sees.

Consequences
------------

This replaces part of ADR 2: its ``data/`` layout of actions, reducers and
selectors, and its rule that a module exposes its data by mounting a reducer.
The rest of ADR 2, organizing code by feature with strict module boundaries,
still stands.

``RequestStatus`` is kept only for server jobs that have stages of their own,
such as a course export or import. It is not a stand-in for a query's status.

Plugins under ``plugins/`` follow the same rules, and import this app's hooks
through the ``CourseAuthoring/`` alias.

``react-redux`` and ``redux`` stay in ``package.json`` for now, because
``@edx/frontend-platform`` lists them as peer dependencies and imports
``react-redux`` whether or not the app passes it a store. Nothing in this app
imports them.

References
----------

* `OEP-67: Use React Query <https://docs.openedx.org/projects/openedx-proposals/en/latest/best-practices/oep-0067/decisions/frontend/0010-react-query.html>`_
* https://react.dev/learn/managing-state
