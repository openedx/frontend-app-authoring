import { useEditorContext } from '@src/editors/EditorContext';
import { useBlockTitle } from '@src/editors/data/apiHooks';
import { blockTypes } from '@src/editors/data/constants/app';

/**
 * The title to show in the header: the block's title, or else a name for its type ("Text" for html blocks, the
 * capitalized type otherwise).
 */
export const getDisplayTitle = (blockType: string | null, blockTitle: string | null): string | null => {
  if (!blockType) {
    return blockTitle;
  }
  if (blockTitle !== null) {
    return blockTitle;
  }
  return (blockType === blockTypes.html)
    ? 'Text'
    : blockType[0].toUpperCase() + blockType.substring(1);
};

/** The title to show in the header for the block being edited. See `getDisplayTitle()`. */
export const useDisplayTitle = (): string | null => {
  const { blockType } = useEditorContext();
  const blockTitle = useBlockTitle();
  return getDisplayTitle(blockType, blockTitle);
};
