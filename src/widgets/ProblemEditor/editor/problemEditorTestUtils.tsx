/* istanbul ignore file */
import React from 'react';

import { editorRender } from '@src/editors/editorTestRender';
import {
  PendingImagesProvider,
  usePendingImages,
} from '@src/editors/sharedComponents/ImageUploadModal/PendingImagesContext';
import { initialProblemState, type ProblemSettings, type ProblemState } from './data/problemReducer';
import { ProblemStateProvider, useProblemState, type ProblemStateContextValue } from './ProblemStateContext';
import { ProblemEditorContextProvider } from './components/EditProblemView/ProblemEditorContext';

export type ProblemStateOverrides = Partial<Omit<ProblemState, 'settings'>> & { settings?: Partial<ProblemSettings>; };

/** The initial problem state with `overrides` applied (`settings` are merged one level deep). */
export const makeProblemState = (overrides: ProblemStateOverrides = {}): ProblemState => ({
  ...initialProblemState,
  ...overrides,
  settings: { ...initialProblemState.settings, ...overrides.settings },
});

type EditorRenderOptions = NonNullable<Parameters<typeof editorRender>[1]>;

const AddPendingImage = ({ name }: { name: string; }) => {
  const { addPendingImage } = usePendingImages();
  React.useEffect(() => {
    const url = `blob:${name}`;
    addPendingImage({
      id: name,
      displayName: name,
      url,
      externalUrl: url,
      portableUrl: url,
      thumbnail: url,
      locked: false,
      file: new File(['x'], name, { type: 'image/png' }),
    });
  }, []);
  return null;
};

/**
 * Renders `children` as if the user had picked an image named `name` while creating the block: under
 * `PendingImagesProvider`, with that image pending.
 */
export const WithPendingImage = ({ name, children }: { name: string; children: React.ReactNode; }) => (
  <PendingImagesProvider>
    <AddPendingImage name={name} />
    {children}
  </PendingImagesProvider>
);

/**
 * Renders `ui` the way the problem editor mounts it: under `ProblemStateProvider` (seeded from `problemState`) and
 * `ProblemEditorContextProvider`, inside `editorRender()`. The editor context defaults to a problem block.
 *
 * `getProblemState()` returns the current problem state, and `problemContext()` the whole context value (state and
 * update functions), so tests can check what the component changed.
 */
export const renderWithProblemState = (
  ui: React.ReactElement,
  {
    problemState = {},
    editorRef = { current: null },
    ...options
  }: EditorRenderOptions & {
    problemState?: ProblemStateOverrides;
    editorRef?: React.MutableRefObject<any>;
  } = {},
) => {
  const latest: { value?: ProblemStateContextValue; } = {};
  const ContextSpy = () => {
    latest.value = useProblemState();
    return null;
  };
  const result = editorRender(
    <ProblemStateProvider initialState={makeProblemState(problemState)}>
      <ProblemEditorContextProvider editorRef={editorRef}>
        <ContextSpy />
        {ui}
      </ProblemEditorContextProvider>
    </ProblemStateProvider>,
    { blockType: 'problem', ...options },
  );
  return {
    ...result,
    getProblemState: () => latest.value!.state,
    problemContext: () => latest.value!,
  };
};
