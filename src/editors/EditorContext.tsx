import React from 'react';
import { isLibraryKey, isLibraryV1Key } from '@src/generic/key-utils';

/**
 * Shared context that's used by all our editors.
 *
 * It holds the identity of the block being edited and the state the editor
 * session shares. It never holds server data: that lives in the React Query
 * hooks in `src/editors/data/apiHooks.ts`, which read their ids from here.
 * Studio and LMS URLs are not here either: whatever builds a URL reads the
 * `STUDIO_BASE_URL` or `LMS_BASE_URL` setting itself.
 */
export interface EditorContext {
  /**
   * The ID of the current course or library.
   * Use `isCourseKey()` from '@src/generic/key-utils' if you need to check what type it is.
   */
  learningContextId: string;
  /**
   * The usage key of the block being edited, e.g. "block-v1:Org+TS100+24+type@html+block@12345" or
   * "lb:Org:lib:html:12345". It is an empty string when a new block is being created (see `shouldCreateBlock`).
   */
  blockId: string;
  /** The block type, e.g. "html", "problem", "video". */
  blockType: string;
  /** True for v1 and v2 library blocks. See `computeIsLibrary()`. */
  isLibrary: boolean;
  /**
   * True when the editor was opened to create a new block rather than edit an existing one: the block id is an
   * empty string and there is a block type. The block is created when the user saves.
   */
  shouldCreateBlock: boolean;
  /**
   * The block title as changed in this editor session, or null if the user has not changed it. This is not server
   * data: it is what will be saved. Any editor can set it (the title header does, and so does picking a problem
   * type). To read the title to show or save, use `useBlockTitle()` from `data/apiHooks.ts`, which falls back to
   * the saved title.
   */
  editedTitle: string | null;
  setEditedTitle: (title: string) => void;
}

export type EditorContextInit = {
  learningContextId: string;
  /** A usage key, or an empty string to create a new block of `blockType`. */
  blockId: string;
  blockType?: string;
};

/** True if the learning context is a v1 or v2 library, or the block is a v2 library block (`lb:`). */
export const computeIsLibrary = (learningContextId: string | null, blockId: string): boolean => (
  isLibraryV1Key(learningContextId)
  || blockId.startsWith('lb:')
  || isLibraryKey(learningContextId)
);

const context = React.createContext<EditorContext | undefined>(undefined);

/** Hook to get the editor context (shared context) */
export function useEditorContext() {
  const ctx = React.useContext(context);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error('This component needs to be wrapped in <EditorContextProvider>');
  }
  return ctx;
}

export const EditorContextProvider: React.FC<{ children: React.ReactNode; } & EditorContextInit> = ({
  children,
  learningContextId,
  blockId,
  blockType = '',
}) => {
  const [editedTitle, setEditedTitle] = React.useState<string | null>(null);
  const ctx: EditorContext = React.useMemo(() => ({
    learningContextId,
    blockId,
    blockType,
    isLibrary: computeIsLibrary(learningContextId, blockId),
    shouldCreateBlock: blockId === '' && !!blockType,
    editedTitle,
    setEditedTitle,
  }), [
    editedTitle,
    // Dependencies - make sure we update the context object if any of these values change:
    learningContextId,
    blockId,
    blockType,
  ]);
  return <context.Provider value={ctx}>{children}</context.Provider>;
};
