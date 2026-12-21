// `src/slots.tsx`, the operations Authoring adds, rather than the `src/slots/` directory.
import { xblockEditorApps } from '@src/slots';
import { addTestApp } from '@src/testUtils';

/**
 * Adds Authoring's block editors to the site config for the current test only, as Authoring does in a site: the test
 * site's Authoring app has no slot operations. A test that renders an editor through `EditorPage`, or asks whether a
 * block type has one, calls this in its body or a `beforeEach`.
 */
export const addXBlockEditorApps = () => {
  xblockEditorApps.forEach((app) => addTestApp(app));
};
