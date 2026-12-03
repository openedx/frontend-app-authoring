import { UpstreamInfo, XBlock } from '@src/data/types';
import { ContainerType } from '@src/generic/key-utils';
import { COMPONENT_TYPES } from '@src/generic/block-type-utils/constants';

export interface MoveInfoData {
  /**
   * The locator of the source block being moved.
   */
  moveSourceLocator: string;
  /**
   * The locator of the parent block where the source is being moved to.
   */
  parentLocator: string;
  /**
   * The index position of the source block.
   */
  sourceIndex: number;
}

export interface CourseOutlineData {
  id: string;
  displayName: string;
  category: string;
  hasChildren: boolean;
  unitLevelDiscussions: boolean;
  childInfo: {
    category: string;
    displayName: string;
    children: XBlock[];
  };
}

export interface ContainerChildData {
  blockId: string;
  blockType: ContainerType | keyof typeof COMPONENT_TYPES;
  id: string;
  name: string;
  upstreamLink: UpstreamInfo;
}

export interface UpstreamReadyToSyncChildrenInfo {
  id: string;
  name: string;
  upstream: string;
  blockType: string;
  downstreamCustomized: string[];
}

/** A unit of the unit page's subsection, as the sequence navigation shows it. */
export interface SequenceUnitData {
  id: string;
  sequenceId: string;
  bookmarked?: boolean;
  complete?: boolean;
  title: string;
  contentType: string;
  graded?: boolean;
  containsContentTypeGatedContent?: boolean;
}

/** The subsection of the unit page. */
export interface SequenceData {
  id: string;
  title: string;
  unitIds?: string[];
}

/**
 * The data of the unit page, from the `container_handler` API, camelCased, plus the
 * subsection and its units in the shape the sequence navigation uses.
 *
 * Only the fields this app reads are listed.
 */
export interface CourseSectionVerticalData {
  /**
   * The unit (or other container) itself: its status, ancestors, permissions and settings.
   * Not typed yet: many components read different parts of it.
   */
  xblockInfo: any;
  xblock: Record<string, any>;
  ancestorXblocks?: Array<{ title: string; isLast?: boolean; children: any[]; }>;
  componentTemplates?: any[];
  courseSequenceIds?: string[];
  nextUrl?: string | null;
  prevUrl?: string | null;
  draftPreviewLink?: string;
  publishedPreviewLink?: string;
  subsectionLocation?: string;
  sequence: SequenceData;
  units?: SequenceUnitData[];
  [key: string]: any;
}

export interface CourseContainerChildrenData {
  canPasteComponent: boolean;
  children: ContainerChildData[];
  isPublished: boolean;
  displayName: string;
  upstreamReadyToSyncChildrenInfo: UpstreamReadyToSyncChildrenInfo[];
}
