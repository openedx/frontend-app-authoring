import { useDefaultTab } from '@src/hooks/useDefaultTab';

import { useIntl } from '@openedx/frontend-base';
import { Tab, Tabs } from '@openedx/paragon';
import { useNavigate } from 'react-router-dom';

import { getItemIcon } from '@src/generic/block-type-utils';
import { withUpstreamGuard } from '@src/course-outline/utils';
import { SidebarTitle } from '@src/generic/sidebar';
import { useCourseItemData, useDuplicateItem } from '@src/course-outline/data/apiHooks';
import Loading from '@src/generic/Loading';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseOutlineContext } from '@src/course-outline/CourseOutlineContext';
import { useOutlineSidebarContext } from '@src/course-outline/outline-sidebar/OutlineSidebarContext';
import { getLibraryId } from '@src/generic/key-utils';
import { possibleSubsectionMoves } from '@src/course-outline/drag-helper/utils';
import { applyReorderMove } from '@src/course-outline/drag-helper/utils';
import { XBlock } from '@src/data/types';
import { useBackNavigation } from '../back-navigation';

import { InfoSection } from './InfoSection';
import { PublishButon } from './PublishButon';
import messages from '../messages';
import { getAuthoringPath } from '@src/paths';
import { SubsectionSettings } from './SubsectionSettings';

export const SubsectionSidebar = () => {
  const intl = useIntl();
  const navigate = useNavigate();

  const {
    currentTabKey,
    setCurrentTabKey,
    selectedContainerState,
    setSelectedContainerState,
    openContainerInfoSidebar,
  } = useOutlineSidebarContext();
  const { subsectionId = '', index } = selectedContainerState ?? {};

  const { data: subsectionData, isLoading } = useCourseItemData(subsectionId);

  const availableTabs = {
    info: 'info',
    settings: 'settings',
  };

  useDefaultTab('subsection');
  const { data: section } = useCourseItemData<XBlock>(selectedContainerState?.sectionId);
  const { courseId, openUnlinkModal } = useCourseAuthoringContext();
  const duplicateMutation = useDuplicateItem(courseId);
  const {
    openPublishModal,
    openDeleteModal,
    sections,
    previewSections,
    commitSubsectionReorder,
  } = useCourseOutlineContext();
  const sectionIndex = sections.findIndex((s) => s.id === selectedContainerState?.sectionId);

  const handleBack = useBackNavigation({
    openContainer: openContainerInfoSidebar,
  });

  const handlePublish = () => {
    if (selectedContainerState?.sectionId && subsectionData?.hasChanges) {
      openPublishModal({
        value: subsectionData,
        sectionId: selectedContainerState?.sectionId,
      });
    }
  };

  if (isLoading || !subsectionData) {
    return <Loading />;
  }

  // Guard actions against upstream reference
  const actions = withUpstreamGuard(subsectionData.actions, section?.upstreamInfo);

  const getPossibleMoves = section ?
    possibleSubsectionMoves(
      [...sections],
      sectionIndex ?? -1,
      section,
      section.childInfo.children,
    ) :
    undefined;

  const canMoveSubsection = (oldIndex: number, step: number) => {
    if (getPossibleMoves && section) {
      const moveDetails = getPossibleMoves(oldIndex, step);
      return moveDetails !== null && !section.upstreamInfo?.upstreamRef;
    }
    // istanbul ignore next: unreachable — getPossibleMoves always set when section exists
    return false;
  };

  const handleMove = (step: number) => {
    if (section && getPossibleMoves && index !== undefined && sectionIndex !== undefined) {
      const moveDetails = getPossibleMoves(index, step);
      applyReorderMove(moveDetails, section, previewSections, commitSubsectionReorder);
      if (moveDetails) {
        const newSectionId = moveDetails.sectionId;
        // A subsection can move to a different section (cross-section move)
        const isCrossSection = newSectionId !== section.id;
        // istanbul ignore next
        const newSectionIndex = isCrossSection
          ? sections.findIndex((s) => s.id === newSectionId)
          : sectionIndex;
        // Cross-section up: goes to end of previous section; cross-section down: goes to start of next section
        // istanbul ignore next
        const newIndex = isCrossSection
          ? (step === -1 ? sections[newSectionIndex].childInfo.children.length : 0)
          : index + step;
        // istanbul ignore next
        setSelectedContainerState(
          selectedContainerState ?
            {
              ...selectedContainerState,
              sectionId: newSectionId,
              index: newIndex,
            } :
            undefined,
        );
      }
    }
  };

  const handleDuplicate = () => {
    const sel = selectedContainerState;
    if (!sel?.currentId || !sel.sectionId) { return; }
    duplicateMutation.mutate({
      itemId: sel.currentId,
      parentId: sel.sectionId,
      sectionId: sel.sectionId,
      subsectionId: sel.subsectionId,
    });
  };

  const handleUnlink = () => {
    openUnlinkModal({
      value: subsectionData,
      sectionId: selectedContainerState?.sectionId,
    });
  };

  const handleDelete = () => {
    const sectionId = selectedContainerState?.sectionId;
    if (!sectionId) { return; }
    openDeleteModal({
      category: 'sequential',
      currentId: subsectionData.id,
      subsectionId: subsectionData.id,
      sectionId,
    });
  };

  const handleViewLibrary = () => {
    const upstreamRef = subsectionData?.upstreamInfo?.upstreamRef;
    if (upstreamRef) {
      const libId = getLibraryId(upstreamRef);
      navigate(getAuthoringPath(`/library/${libId}/subsection/${upstreamRef}`));
    }
  };

  return (
    <>
      <SidebarTitle
        title={subsectionData?.displayName || ''}
        icon={getItemIcon(subsectionData?.category || '')}
        onBackBtnClick={handleBack}
        menuProps={{
          itemId: subsectionId,
          index: index ?? -1,
          actions,
          canMoveItem: canMoveSubsection,
          onClickDuplicate: handleDuplicate,
          onClickMoveUp: () => handleMove(-1),
          onClickMoveDown: () => handleMove(1),
          onClickUnlink: handleUnlink,
          onClickDelete: handleDelete,
          onClickViewLibrary: handleViewLibrary,
        }}
      />
      {subsectionData?.hasChanges && <PublishButon onClick={handlePublish} />}
      <Tabs
        variant="tabs"
        className="my-2 mx-n3.5"
        id="add-content-tabs"
        activeKey={currentTabKey}
        onSelect={setCurrentTabKey}
        mountOnEnter
      >
        <Tab eventKey={availableTabs.info} title={intl.formatMessage(messages.infoTabText)}>
          <InfoSection itemId={subsectionId} />
        </Tab>
        <Tab eventKey={availableTabs.settings} title={intl.formatMessage(messages.settingsTabText)}>
          {/* key is required to reset local state of tab */}
          <SubsectionSettings key={subsectionId} subsectionId={subsectionId} />
        </Tab>
      </Tabs>
    </>
  );
};
