import React from 'react';

import './GamesEditor.scss';
import { useBlockTitle, useEditorBlock } from '@src/editors/data/apiHooks';
import { useLatestBlockTitle } from '@src/editors/containers/EditorContainer/hooks';
import { useEditorContext } from '@src/editors/EditorContext';
import { isLibraryKey } from '@src/generic/key-utils';
import GameEditor from './components/GameEditor';
import { useGameState } from './data/useGameState';
import { getContent, validateCards } from './gameContent';
import type { BlockEditorProps } from './types';

/**
 * Mirrors the shared save's course refresh so the outline picks up the change.
 * The shared save (`useSaveBlock()`) does this itself; this editor does not
 * go through it.
 */
const triggerCourseRefresh = () => {
  const storageKey = 'courseRefreshTriggerOnComponentEditSave';
  const now = Date.now().toString();
  try {
    // Session storage, as the shared save uses: it keeps the signal to this
    // tab, where local storage would also fire it in every other Studio tab.
    sessionStorage.setItem(storageKey, now);
    window.dispatchEvent(new StorageEvent('storage', { key: storageKey, newValue: now }));
  } catch {
    // Storage can be unavailable (private mode); the refresh is a nicety.
  }
};

export const GamesEditorForBlock = ({
  blockId,
  onCancel,
  onSave,
}: BlockEditorProps) => {
  const { learningContextId } = useEditorContext();
  // Everything the API layer needs to reach this block. `isLibrary` says
  // whether the block's handler URLs are issued by the server (v2 libraries)
  // rather than fixed, which is decided by the learning context. Legacy (v1)
  // libraries are deliberately not included: their blocks have legacy usage
  // keys, which the v2 resolver rejects, and they use the fixed route.
  const block = React.useMemo(() => (blockId
    ? { blockId, isLibrary: isLibraryKey(learningContextId) }
    : null), [blockId, learningContextId]);
  const { state, actions } = useGameState(block);
  // False once this editor has gone away (Cancel -> Discard changes, or the
  // host moving to another block). A save can still be waiting on an upload at
  // that point, and must not go on to persist what the author walked away from.
  const mountedRef = React.useRef(true);
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  // The title lives in the editor context, which EditorContainer's title
  // header writes to; read it the same way the shared save does.
  const blockTitle = useBlockTitle();
  // The save reads the title when it goes out, not from the render that made
  // `handleSave`: the title header commits a pending edit on blur, which
  // EditorContainer triggers (and flushes) as Save starts, and the author can
  // retitle while the save waits on an upload. EditorContainer locks the header
  // once the override has been called.
  const latestTitle = useLatestBlockTitle();
  // The title is saved by this editor but edited in EditorContainer's header, so the
  // game state never sees it change. Compare against the block as loaded.
  const { data: savedBlock } = useEditorBlock();
  const isTitleDirty = !!savedBlock && (blockTitle ?? '') !== (savedBlock.display_name ?? '');
  // Set as soon as the block accepts a save, so from then on the editor reports
  // nothing unsaved. EditorContainer stops the leave-page warning itself once
  // the save has resolved, before it tells the host.
  const persistedRef = React.useRef(false);
  const isDirty = React.useCallback(
    () => !persistedRef.current && (state.isDirty || isTitleDirty),
    [state.isDirty, isTitleDirty],
  );

  const handleSave = React.useCallback(() => {
    if (!state.isLoaded) {
      return Promise.reject(new Error('Game settings have not loaded yet; refusing to save.'));
    }
    // An image upload may still be in flight. Wait for it, then
    // read the state as it stands afterwards; otherwise the card is written
    // without the image change and the editor closes on top of it.
    return actions.waitForPendingRequests()
      .then(() => {
        if (!mountedRef.current) {
          throw new Error('The editor was closed before the save went out; nothing was saved.');
        }
        const latest = actions.getLatestState();
        // Validation ran at the click, before the wait. An upload that landed
        // since can have made a card invalid (an image with no text).
        const { errors, isValid } = validateCards(latest);
        if (!isValid) {
          throw Object.assign(new Error('Game cards failed validation.'), { validationErrors: errors });
        }
        const content = getContent({
          type: latest.type,
          settings: latest.settings,
          list: latest.list,
        });
        return actions.save({
          gameType: content.gameType,
          isShuffled: content.isShuffled,
          hasTimer: content.hasTimer,
          cards: content.cards,
          title: latestTitle.current,
        });
      })
      .then((response) => {
        persistedRef.current = true;
        // The save did land, so the outline still needs to pick it up.
        triggerCourseRefresh();
        // The host gets this. EditorContainer sends the save event and passes it
        // to `onSave`, unless this editor has gone away in the meantime.
        return response.data;
      });
  }, [actions, state.isLoaded, latestTitle]);

  return (
    <GameEditor
      onCancel={onCancel}
      onSave={onSave}
      // The load is owned by useGameState, so the editor is "finished" as soon
      // as that first fetch resolves.
      blockFinished={state.isLoaded}
      settings={state.settings}
      type={state.type}
      list={state.list}
      isDirty={isDirty}
      error={state.error}
      loadFailed={state.loadFailed}
      {...actions}
      // After `{...actions}`, to replace their `save`, which only sends the request.
      save={handleSave}
    />
  );
};
