import { useEffect } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { useNavigate, useParams } from 'react-router-dom';
import { Tag } from '@openedx/paragon/icons';
import { useQueryClient } from '@tanstack/react-query';
import { useToggle } from '@openedx/paragon';

import { SidebarContent, SidebarSection, SidebarTitle } from '@src/generic/sidebar';
import { ContentTagsSnippet } from '@src/content-tags-drawer';
import { getItemIcon } from '@src/generic/block-type-utils';
import { useIframe } from '@src/generic/hooks/context/hooks';
import { messageTypes } from '@src/course-unit/constants';
import { dispatchShowMoveXBlockModal } from '@src/course-unit/iframeEvents';
import { LibraryReferenceCard } from '@src/generic/library-reference-card/LibraryReferenceCard';
import { useCourseUnitContext } from '@src/course-unit/CourseUnitContext';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { courseOutlineQueryKeys } from '@src/course-outline/data/queryKeys';
import { useCourseItemData } from '@src/course-outline/data/apiHooks';
import { getLibraryId } from '@src/generic/key-utils';
import { useUnlinkDownstream, UnlinkModal } from '@src/generic/unlink-modal';
import { useClipboard } from '@src/generic/clipboard';
import DeleteModal from '@src/generic/delete-modal/DeleteModal';
import Loading from '@src/generic/Loading';
import {
  useCourseUnitXBlockInfo,
  useDeleteUnitItem,
  useDuplicateUnitItem,
  useReloadCourseUnit,
} from '@src/course-unit/data/apiHooks';

import { useUnitSidebarContext } from '@src/course-unit/unit-sidebar/UnitSidebarContext';
import { getAuthoringPath } from '@src/paths';
import messages from './messages';

/**
 * Sidebar info for components
 */
export const ComponentInfoSidebar = () => {
  const intl = useIntl();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { sendMessageToIframe } = useIframe();
  const { copyToClipboard } = useClipboard();
  const { blockId = '' } = useParams();
  const { data: unitData } = useCourseUnitXBlockInfo(blockId);
  const deleteMutation = useDeleteUnitItem(blockId, { refetchChildren: false });
  const duplicateMutation = useDuplicateUnitItem(blockId);
  const reloadCourseUnit = useReloadCourseUnit(blockId);
  const { courseId } = useCourseAuthoringContext();
  const sectionId = unitData?.ancestorInfo?.ancestors?.find(
    (ancestor) => ancestor.category === 'chapter',
  )?.id;
  const [isUnlinkModalOpen, openUnlinkModal, closeUnlinkModal] = useToggle(false);
  const [isDeleteModalOpen, openDeleteModal, closeDeleteModal] = useToggle(false);

  const {
    selectedComponentId,
    setCurrentPageKey,
  } = useUnitSidebarContext();
  const { mutateAsync: unlinkDownstream } = useUnlinkDownstream();

  const { data: componentItemData } = useCourseItemData(selectedComponentId ?? undefined);
  const { movedXBlockParams } = useCourseUnitContext();

  useEffect(() => {
    if (movedXBlockParams.isSuccess && movedXBlockParams.sourceLocator === selectedComponentId) {
      setCurrentPageKey('info', null);
    }
  }, [movedXBlockParams]);

  if (!componentItemData) {
    return <Loading />;
  }

  // re-create actions object for customizations
  const actions = { ...componentItemData.actions };
  actions.deletable = actions.deletable && !unitData?.upstreamInfo?.upstreamRef;
  actions.duplicable = actions.duplicable && !unitData?.upstreamInfo?.upstreamRef;

  // istanbul ignore next
  const handleBack = () => {
    setCurrentPageKey('info', null);
  };

  const handleGoToParent = (containerId: string) => {
    navigate(getAuthoringPath(`/course/${courseId}?show=${encodeURIComponent(containerId)}`));
  };

  // istanbul ignore next
  const handlePostChange = () => {
    sendMessageToIframe(messageTypes.refreshXBlock, null);
    queryClient.invalidateQueries({
      queryKey: courseOutlineQueryKeys.courseItemId(sectionId),
    });
  };

  const handleDuplicate = async () => {
    if (selectedComponentId && unitData?.id) {
      // `mutateAsync()`, so that every duplicate tells the iframe about its copy (see
      // `handleDuplicate` in `useCourseUnit()`).
      let result: { courseKey: string; locator: string; };
      try {
        result = await duplicateMutation.mutateAsync(selectedComponentId);
      } catch {
        // The error alert shows the failure.
        return;
      }
      sendMessageToIframe(
        messageTypes.completeXBlockDuplicating,
        { courseKey: result.courseKey, locator: result.locator },
      );
    }
  };

  const handleDeleteSubmit = async () => {
    if (selectedComponentId && unitData?.id) {
      try {
        await deleteMutation.mutateAsync(selectedComponentId);
        sendMessageToIframe(messageTypes.completeXBlockDeleting, { locator: selectedComponentId });
      } catch {
        // The error alert shows the failure.
      }
      closeDeleteModal();
      setCurrentPageKey('info', null);
      // Load the children again from scratch, which also mounts the XBlock iframe again. The
      // delete only refetches the unit's own data (`refetchChildren: false`).
      void reloadCourseUnit('children');
    }
  };

  const handleUnlinkSubmit = async () => {
    if (selectedComponentId) {
      await unlinkDownstream({
        downstreamBlockId: selectedComponentId,
      }, {
        onSuccess: () => {
          closeUnlinkModal();
          queryClient.invalidateQueries({
            queryKey: courseOutlineQueryKeys.courseItemId(selectedComponentId),
          });
          void reloadCourseUnit('children');
        },
      });
    }
  };

  const handleMove = () => {
    if (!selectedComponentId || !unitData?.id) {
      return;
    }
    dispatchShowMoveXBlockModal(
      {
        id: selectedComponentId,
        displayName: componentItemData?.displayName ?? '',
        category: componentItemData?.category ?? '',
      },
      {
        id: unitData.id,
        displayName: unitData.displayName ?? '',
        category: 'vertical',
      },
    );
  };

  return (
    <>
      <SidebarTitle
        title={componentItemData?.displayName || ''}
        icon={getItemIcon(componentItemData?.category || '')}
        onBackBtnClick={handleBack}
        menuProps={{
          itemId: selectedComponentId || '',
          index: 0,
          actions,
          onClickDuplicate: handleDuplicate,
          onClickUnlink: openUnlinkModal,
          onClickDelete: openDeleteModal,
          onClickViewLibrary: () => {
            const upstreamRef = componentItemData?.upstreamInfo?.upstreamRef;
            if (upstreamRef) {
              const libId = getLibraryId(upstreamRef);
              navigate(getAuthoringPath(`/library/${libId}/components/${upstreamRef}`));
            }
          },
          onClickCopy: () => copyToClipboard(selectedComponentId ?? ''),
          onClickMove: !unitData?.upstreamInfo?.upstreamRef ? handleMove : undefined,
        }}
      />
      <LibraryReferenceCard
        itemId={selectedComponentId}
        sectionId={sectionId}
        goToParent={handleGoToParent}
        postChange={handlePostChange}
      />
      <SidebarContent>
        <SidebarSection
          title={intl.formatMessage(messages.sidebarSectionTaxonomies)}
          icon={Tag}
        >
          <ContentTagsSnippet contentId={selectedComponentId || ''} />
        </SidebarSection>
      </SidebarContent>
      <UnlinkModal
        isOpen={isUnlinkModalOpen}
        close={closeUnlinkModal}
        onUnlinkSubmit={handleUnlinkSubmit}
        displayName={componentItemData?.displayName}
        category="vertical"
      />
      <DeleteModal
        isOpen={isDeleteModalOpen}
        close={closeDeleteModal}
        category={componentItemData?.category}
        onDeleteSubmit={handleDeleteSubmit}
      />
    </>
  );
};
