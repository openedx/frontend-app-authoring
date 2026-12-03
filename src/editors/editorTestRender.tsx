import React from 'react';
import {
  render as baseRender,
  makeWrapper,
  RouteOptions,
  WrapperOptions,
} from '../testUtils';
import { EditorContextProvider, type EditorContextInit } from './EditorContext';

/**
 * Options for the editor test wrappers.
 *
 * The `EditorContext` values (`learningContextId`, `blockId`, `blockType`, `studioEndpointUrl`, `lmsEndpointUrl`)
 * can be given directly. When they are not, they fall back to defaults: an html block in the test course (or a
 * library block, if `learningContextId` is a library), and the `STUDIO_BASE_URL` / `LMS_BASE_URL` settings.
 */
export type EditorTestOptions = Partial<EditorContextInit>;

export const defaultLearningContextId = 'course-v1:Org+COURSE+RUN';

/** Work out the EditorContext values a test asked for, filling in the defaults described in `EditorTestOptions`. */
export const getEditorContextInit = ({
  learningContextId = defaultLearningContextId,
  blockId,
  blockType,
  studioEndpointUrl,
  lmsEndpointUrl,
}: EditorTestOptions = {}): EditorContextInit => {
  const resolvedBlockType = blockType ?? 'html';
  const defaultBlockId = learningContextId.startsWith('lib:')
    ? `lb:${learningContextId.substring(4)}:${resolvedBlockType}:test-block`
    : `block-v1:${learningContextId.substring(10)}+type@${resolvedBlockType}+block@test-block`;
  return {
    learningContextId,
    blockId: blockId !== undefined ? blockId : defaultBlockId,
    blockType: resolvedBlockType,
    studioEndpointUrl,
    lmsEndpointUrl,
  };
};

const makeEditorProviders = (options: EditorTestOptions) => {
  const contextInit = getEditorContextInit(options);
  const EditorProviders = ({ children }: { children: React.ReactNode; }) => (
    <EditorContextProvider {...contextInit}>
      {children}
    </EditorContextProvider>
  );
  return EditorProviders;
};

/**
 * Custom render function for testing React components with the editor context.
 *
 * Wraps the provided UI in the EditorContextProvider, so that components under test have access to the editor's
 * identity and configuration.
 */
export const editorRender = (
  ui: React.ReactElement,
  {
    learningContextId,
    blockId,
    blockType,
    studioEndpointUrl,
    lmsEndpointUrl,
    ...options
  }:
    & Omit<WrapperOptions, 'extraWrapper'>
    & RouteOptions
    & EditorTestOptions = {},
) =>
  baseRender(ui, {
    ...options,
    extraWrapper: makeEditorProviders({
      learningContextId,
      blockId,
      blockType,
      studioEndpointUrl,
      lmsEndpointUrl,
    }),
  });

/**
 * A `wrapper` for `renderHook()` that provides everything `editorRender()` does. Call `initializeMocks()` first.
 *
 * ```
 * const { result } = renderHook(() => useEditorBlock(), { wrapper: makeEditorWrapper({ blockType: 'problem' }) });
 * ```
 */
export const makeEditorWrapper = (options: EditorTestOptions = {}) =>
  makeWrapper({
    extraWrapper: makeEditorProviders(options),
  });
