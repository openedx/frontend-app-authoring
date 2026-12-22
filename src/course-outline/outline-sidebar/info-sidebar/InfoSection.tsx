import { useIntl } from '@edx/frontend-platform/i18n';
import { useToggle } from '@openedx/paragon';
import { SchoolOutline, Tag } from '@openedx/paragon/icons';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getTagsPermissions } from '@src/authz/permissionHelpers';
import { ContentTagsDrawerSheet, ContentTagsSnippet } from '@src/content-tags-drawer';
import { invalidateLinksQuery } from '@src/course-libraries/data/apiHooks';
import { courseOutlineQueryKeys } from '@src/course-outline/data/queryKeys';
import { useCourseItemData } from '@src/course-outline/data/apiHooks';
import { useOutlineSidebarContext } from '@src/course-outline/outline-sidebar/OutlineSidebarContext';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { ComponentCountSnippet, getItemIcon } from '@src/generic/block-type-utils';
import { normalizeContainerType } from '@src/generic/key-utils';
import { SidebarContent, SidebarSection } from '@src/generic/sidebar';
import { searchFilter, useGetBlockTypes } from '@src/search-manager';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { LibraryReferenceCard } from '@src/generic/library-reference-card/LibraryReferenceCard';
import messages from '../messages';

interface Props {
  itemId: string;
}

export const InfoSection = ({ itemId }: Props) => {
  const intl = useIntl();
  const queryClient = useQueryClient();
  const { data: itemData } = useCourseItemData(itemId);
  const { data: componentData } = useGetBlockTypes(
    searchFilter().eq('breadcrumbs.usage_key', itemId).build(),
    'course',
  );
  const category = normalizeContainerType(itemData?.category || '');
  const { selectedContainerState, openContainerInfoSidebar } = useOutlineSidebarContext();
  const { courseId } = useCourseAuthoringContext();

  const [isManageTagsDrawerOpen, openManageTagsDrawer, closeManageTagsDrawer] = useToggle(false);
  const { canManageTags } = useCourseUserPermissions(courseId, getTagsPermissions(courseId));

  /**
   * Called after a library component sync operation completes (e.g. accepting or ignoring
   * an upstream update). Refreshes all stale data that may have been affected:
   *   - Re-fetches the parent section's outline data so counts/status stay current.
   *   - Invalidates the library links query so the sync-status badges update.
   *   - Invalidates the full course outline query so the top-level view reflects the change.
   */
  // istanbul ignore next
  const handleOnPostChangeSync = useCallback(() => {
    // invalidating section data will update all children blocks as well.
    if (selectedContainerState?.sectionId) {
      queryClient.invalidateQueries({
        queryKey: courseOutlineQueryKeys.courseItemId(selectedContainerState?.sectionId),
      });
    }
    if (courseId) {
      invalidateLinksQuery(queryClient, courseId);
    }
  }, [selectedContainerState, queryClient, courseId]);

  /* istanbul ignore next: early return guard, itemData always loaded by parent */
  if (!itemData) {
    return null;
  }

  return (
    <>
      <LibraryReferenceCard
        itemId={itemId}
        sectionId={selectedContainerState?.sectionId}
        postChange={handleOnPostChangeSync}
        goToParent={openContainerInfoSidebar}
      />
      <SidebarContent>
        <SidebarSection
          title={intl.formatMessage(messages[`${category}ContentSummaryText`])}
          icon={getItemIcon(itemData?.category || SchoolOutline)}
        >
          {componentData && <ComponentCountSnippet componentData={componentData} />}
        </SidebarSection>
        <SidebarSection
          title={intl.formatMessage(messages.sidebarSectionTaxonomy)}
          icon={Tag}
          actions={canManageTags ?
            [
              {
                label: intl.formatMessage(messages.sidebarSectionTaxonomyManageTags),
                onClick: openManageTagsDrawer,
              },
            ] :
            undefined}
        >
          <ContentTagsSnippet contentId={itemId} />
        </SidebarSection>
      </SidebarContent>
      <ContentTagsDrawerSheet
        id={itemId}
        onClose={closeManageTagsDrawer}
        showSheet={isManageTagsDrawerOpen}
      />
    </>
  );
};
