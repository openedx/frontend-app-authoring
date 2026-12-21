// `@src/slots` here is `src/slots.tsx` (the slot operations Authoring adds), not the `src/slots/` directory.
import { xblockEditorApps } from '@src/slots';
import { addTestApp } from '@src/testUtils';

/**
 * Adds Authoring's block editors to the site config, for the current test only. A site gets them from Authoring's slot
 * operations, but the test site's Authoring app has none. Call this in the body or a `beforeEach` of a test that
 * renders an editor through `EditorPage`, or that asks whether a block type has an editor.
 */
export const addXBlockEditorApps = () => {
  xblockEditorApps.forEach((app) => addTestApp(app));
};
