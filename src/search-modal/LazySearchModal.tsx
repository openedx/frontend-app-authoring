import { lazy } from 'react';

/**
 * The content search modal, loaded on first render in a chunk of its own. This keeps the search UI and its client out
 * of the code that renders the modal until it opens. Render it inside a `Suspense`.
 */
const LazySearchModal = lazy(() => import(/* webpackChunkName: "authoring-search-modal" */ './SearchModal'));

export default LazySearchModal;
