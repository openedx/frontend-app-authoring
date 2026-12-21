import { lazy } from 'react';

/**
 * The content search modal, loaded on first render in a chunk of its own: the search UI and its client stay out of the
 * code that renders it until it opens. Render it inside a `Suspense`.
 */
const LazySearchModal = lazy(() => import(/* webpackChunkName: "authoring-search-modal" */ './SearchModal'));

export default LazySearchModal;
