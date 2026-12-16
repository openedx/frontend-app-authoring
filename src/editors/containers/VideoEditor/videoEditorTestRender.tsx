/**
 * Test helpers for components that read the video editor state. They wrap `editorRender()` and
 * `makeEditorWrapper()` with a `VideoEditorProvider` seeded with the given state.
 */
import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import { editorRender, makeEditorWrapper, type EditorTestOptions } from '@src/editors/editorTestRender';
import { initialVideoState, type VideoState } from './data/videoState';
import { VideoEditorProvider } from './VideoEditorContext';

/** The Studio the editors talk to in tests: the `STUDIO_BASE_URL` setting. */
export const studioBaseUrl = (): string => getSiteConfig().cmsBaseUrl ?? '';
export const courseId = 'course-v1:Org+TS100+24';
export const courseBlockId = 'block-v1:Org+TS100+24+type@video+block@123';
export const libraryId = 'lib:Org:lib1';
export const libraryBlockId = 'lb:Org:lib1:video:123';

export interface VideoTestOptions extends EditorTestOptions {
  /** Fields to set on top of the initial (empty) video state. */
  videoState?: Partial<VideoState>;
  /** Receives the latest state, as `VideoEditor` does for saving. */
  stateRef?: React.MutableRefObject<VideoState | null>;
}

/** The editor context of a course video block, unless overridden. */
const withDefaults = (options: EditorTestOptions): EditorTestOptions => ({
  learningContextId: courseId,
  blockId: options.learningContextId?.startsWith('lib:') ? libraryBlockId : courseBlockId,
  blockType: 'video',
  ...options,
});

export const renderWithVideoEditor = (
  ui: React.ReactElement,
  { videoState, stateRef, ...options }: VideoTestOptions & Parameters<typeof editorRender>[1] = {},
) =>
  editorRender(
    <VideoEditorProvider initialState={{ ...initialVideoState, ...videoState }} stateRef={stateRef}>
      {ui}
    </VideoEditorProvider>,
    withDefaults(options),
  );

/** A `renderHook` wrapper with the editor providers and a `VideoEditorProvider`. Call `initializeMocks()` first. */
export const makeVideoEditorWrapper = ({ videoState, stateRef, ...options }: VideoTestOptions = {}) => {
  const EditorWrapper = makeEditorWrapper(withDefaults(options));
  const VideoEditorWrapper = ({ children }: { children: React.ReactNode; }) => (
    <EditorWrapper>
      <VideoEditorProvider initialState={{ ...initialVideoState, ...videoState }} stateRef={stateRef}>
        {children}
      </VideoEditorProvider>
    </EditorWrapper>
  );
  return VideoEditorWrapper;
};
