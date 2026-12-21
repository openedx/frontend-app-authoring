import type { WaffleFlagsStatus } from '@src/data/api';

type OptOutFlags = Partial<Record<string, keyof WaffleFlagsStatus>>;

/**
 * Block types whose editor in this app a course can switch off, in favour of the block's own `studio_view` (legacy
 * Studio's modal). This applies whichever app provides the editor. A type is listed here only when that view exists.
 * The games block, for example, has none, so its editor cannot be switched off.
 */
const optOutFlags: OptOutFlags = {
  pdf: 'useNewPdfEditor',
};

/** Whether the course's waffle flags switch off this app's editor for `blockType`. */
export const isEditorOptedOut = (
  blockType: string,
  waffleFlags: Pick<WaffleFlagsStatus, 'useNewPdfEditor'>,
): boolean => {
  const optOutFlag = optOutFlags[blockType];
  return optOutFlag ? !waffleFlags[optOutFlag] : false;
};
