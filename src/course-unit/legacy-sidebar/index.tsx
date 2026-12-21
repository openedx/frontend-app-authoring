import { useParams } from 'react-router-dom';
import { Stack } from '@openedx/paragon';
import LegacyUnitSidebarSlot from '@src/slots/LegacyUnitSidebarSlot';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import TagsSidebarControls from '@src/content-tags-drawer/tags-sidebar-controls';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getTagsPermissions } from '@src/authz/permissionHelpers';
import SidebarSection from './SidebarSection';
import LocationInfo from './LocationInfo';
import SplitTestSidebarInfo from './SplitTestSidebarInfo';
import { getAuthoringConfig } from '@src/config';
import PublishControls from '../unit-sidebar/unit-info/PublishControls';

export type XBlock = {
  id: string;
  name: string;
  blockType: string;
};

export interface LegacySidebarProps {
  unitTitle: string;
  xBlocks: XBlock[];
  readOnly: boolean;
  isUnitVerticalType: boolean;
  isSplitTestType: boolean;
}

/**
 * Sidebar that renders the unit details.
 *
 * This is an old sidebar replaced by src/course-unit/unit-sidebar/unit-info/UnitInfoSidebar.tsx
 * When the new sidebar is active by default, this sidebar will be removed.
 */
const LegacySidebar = ({
  unitTitle,
  isUnitVerticalType,
  xBlocks,
  readOnly,
  isSplitTestType,
}: LegacySidebarProps) => {
  const { blockId } = useParams();
  const { courseId } = useCourseAuthoringContext();
  const { canManageTags } = useCourseUserPermissions(courseId, getTagsPermissions(courseId));

  if (!blockId) {
    return null;
  }

  return (
    <Stack gap={3} className="px-4 mw-sm">
      {isUnitVerticalType && (
        <LegacyUnitSidebarSlot
          blockId={blockId}
          courseId={courseId}
          unitTitle={unitTitle}
          xBlocks={xBlocks}
          readOnly={readOnly}
        >
          <SidebarSection data-testid="course-unit-sidebar">
            <PublishControls blockId={blockId} />
          </SidebarSection>
          {getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES && (
            <SidebarSection className="tags-sidebar">
              <TagsSidebarControls readOnly={readOnly} canManageTags={canManageTags} />
            </SidebarSection>
          )}
          <SidebarSection data-testid="course-unit-location-sidebar">
            <LocationInfo />
          </SidebarSection>
        </LegacyUnitSidebarSlot>
      )}
      {isSplitTestType && (
        <SidebarSection data-testid="course-split-test-sidebar">
          <SplitTestSidebarInfo />
        </SidebarSection>
      )}
    </Stack>
  );
};

export default LegacySidebar;
