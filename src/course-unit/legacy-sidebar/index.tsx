import { useParams } from 'react-router-dom';
// FB-TODO(course-unit): port to the Slot API (F8)
import { PluginSlot } from '@openedx/frontend-plugin-framework/dist';
import { Stack } from '@openedx/paragon';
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
        <PluginSlot
          id="org.openedx.frontend.authoring.course_unit_sidebar.v1"
          idAliases={['course_authoring_unit_sidebar_slot']}
          pluginProps={{
            blockId,
            courseId,
            unitTitle,
            xBlocks,
            readOnly,
          }}
        >
          <SidebarSection data-testid="course-unit-sidebar">
            <PublishControls blockId={blockId} />
          </SidebarSection>
          {getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES === 'true' && (
            <SidebarSection className="tags-sidebar">
              <TagsSidebarControls readOnly={readOnly} canManageTags={canManageTags} />
            </SidebarSection>
          )}
          <SidebarSection data-testid="course-unit-location-sidebar">
            <LocationInfo />
          </SidebarSection>
        </PluginSlot>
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
