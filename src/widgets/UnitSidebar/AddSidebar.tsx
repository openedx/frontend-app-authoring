import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Button,
  Icon,
  Stack,
  StandardModal,
  Tab,
  Tabs,
  useToggle,
} from '@openedx/paragon';
import { ChevronLeft, ChevronRight } from '@openedx/paragon/icons';
import { FormattedMessage, useIntl } from '@openedx/frontend-base';

import { getItemIcon } from '@src/generic/block-type-utils';
import { SidebarContent, SidebarSection, SidebarTitle } from '@src/generic/sidebar';
import { MultiLibraryProvider } from '@src/library-authoring/common/context/MultiLibraryContext';
import { ComponentPicker, SelectedComponent } from '@src/library-authoring';
import { ContentType } from '@src/library-authoring/routes';
import { SidebarFilters } from '@src/library-authoring/library-filters/SidebarFilters';
import { COMPONENT_TYPES } from '@src/generic/block-type-utils/constants';
import { BlockCardButton, BlockTemplate } from '@src/generic/sidebar/BlockCardButton';
import { useWaffleFlags } from '@src/data/apiHooks';
import { useXBlockEditors } from '@src/slots/XBlockEditorSlot/useXBlockEditors';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import EditorPage from '@src/editors/EditorPage';
import VideoSelectorPage from '@src/editors/VideoSelectorPage';
import { useIframe } from '@src/generic/hooks/context/hooks';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';

import { useCourseSectionVertical, useCourseUnitXBlockInfo, useReloadCourseUnit } from '@src/course-unit/data/apiHooks';
import { useUnitSidebarContext } from '@src/course-unit/unit-sidebar/UnitSidebarContext';
import messages from './messages';
import { useHandleCreateNewCourseXBlock } from '@src/course-unit/hooks';
import { messageTypes } from '@src/course-unit/constants';

/**
 * Tab of the add sidebar to add new content to the unit
 */
const AddNewContent = () => {
  const intl = useIntl();
  const { sendMessageToIframe } = useIframe();
  const { blockId } = useParams();
  const { courseId } = useCourseAuthoringContext();
  const { data: sectionVertical } = useCourseSectionVertical(blockId);
  const componentTemplates = sectionVertical?.componentTemplates ?? [];
  const [blockType, setBlockType] = useState<string | null>(null);
  const [newBlockId, setNewBlockId] = useState<string | null>(null);
  const [editorExtraProps, setEditorExtraProps] = useState<Record<string, any> | null>(null);
  const waffleFlags = useWaffleFlags(courseId ?? undefined);
  const { hasBuiltInEditor } = useXBlockEditors();
  const { useVideoGalleryFlow } = waffleFlags;
  const [isXBlockEditorModalOpen, showXBlockEditorModal, closeXBlockEditorModal] = useToggle();
  const [isVideoSelectorModalOpen, showVideoSelectorModal, closeVideoSelectorModal] = useToggle();
  const [isAdvancedPageOpen, showAdvancedPage, closeAdvancedPage] = useToggle();

  // Build problem templates
  const problemTemplates: BlockTemplate[] = [];
  Object.values(ProblemTypeKeys).map((key) => (
    problemTemplates.push({
      displayName: intl.formatMessage(messages[`problemType.${key}.title`]),
      boilerplateName: key,
    })
  ));

  // Pre-process block templates
  const templatesByType = componentTemplates.reduce((acc, item) => {
    let result = item;
    // (1) All types have at least one template of the same type.
    //     In that case, it's left empty to avoid rendering that single template.
    // (2) Set the problem templates required for this component.
    if (item.type === 'problem') {
      result = {
        ...item,
        templates: problemTemplates,
      };
    } else if (item.templates.length === 1) {
      result = {
        ...item,
        templates: [],
      };
    }

    return {
      ...acc,
      [item.type]: result,
    };
  }, {});

  if (courseId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing courseId.');
  }

  if (blockId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing blockId.');
  }

  const handleCreateXBlock = useHandleCreateNewCourseXBlock({ blockId });
  // The new block was created before its editor opened: load the page again to show it.
  const reloadCourseUnit = useReloadCourseUnit(blockId);

  const onXBlockSave = useCallback(/* istanbul ignore next */ () => {
    closeXBlockEditorModal();
    closeVideoSelectorModal();
    sendMessageToIframe(messageTypes.refreshXBlock, null);
    void reloadCourseUnit();
  }, [closeXBlockEditorModal, sendMessageToIframe, reloadCourseUnit]);

  const onXBlockCancel = useCallback(/* istanbul ignore next */ () => {
    closeXBlockEditorModal();
    closeVideoSelectorModal();
    void reloadCourseUnit();
  }, [closeXBlockEditorModal, reloadCourseUnit]);

  /* eslint-disable no-void */
  /**
   * Creates a block of `editorType`, then opens this app's editor on it if the site has one for that type. Otherwise
   * it only creates the block. The unit then shows the block, and its Edit button opens legacy Studio's editor.
   */
  const createAndEdit = (
    editorType: string,
    body: Parameters<typeof handleCreateXBlock>[0],
    { otherwise = body, extraProps }: {
      otherwise?: Parameters<typeof handleCreateXBlock>[0];
      extraProps?: Record<string, any>;
    } = {},
  ) => {
    if (!hasBuiltInEditor(editorType, waffleFlags)) {
      void handleCreateXBlock(otherwise);
      return;
    }
    void handleCreateXBlock(body, /* istanbul ignore next */ ({ locator }) => {
      if (extraProps) {
        setEditorExtraProps(extraProps);
      }
      setBlockType(editorType);
      setNewBlockId(locator);
      if (editorType === COMPONENT_TYPES.video && useVideoGalleryFlow) {
        showVideoSelectorModal();
      } else {
        showXBlockEditorModal();
      }
    });
  };

  const handleSelection = useCallback((type: string, moduleName?: string) => {
    switch (type) {
      case COMPONENT_TYPES.dragAndDrop:
        void handleCreateXBlock({ type, parentLocator: blockId });
        break;
      case COMPONENT_TYPES.problem:
        createAndEdit(type, { type, parentLocator: blockId }, { extraProps: { problemType: moduleName } });
        break;
      case COMPONENT_TYPES.video:
        createAndEdit(type, { type, parentLocator: blockId });
        break;
      case COMPONENT_TYPES.openassessment:
        void handleCreateXBlock({ boilerplate: moduleName, category: type, parentLocator: blockId });
        break;
      case COMPONENT_TYPES.itembank:
        void handleCreateXBlock({ type, category: 'itembank', parentLocator: blockId });
        break;
      case COMPONENT_TYPES.html:
        createAndEdit(type, { type, boilerplate: moduleName, parentLocator: blockId });
        break;
      case COMPONENT_TYPES.advanced:
        createAndEdit(
          moduleName!,
          { type: moduleName, parentLocator: blockId },
          { otherwise: { type: moduleName, category: moduleName, parentLocator: blockId } },
        );
        break;
      /* istanbul ignore next */
      default:
        break;
    }
  }, [blockId, waffleFlags, hasBuiltInEditor, useVideoGalleryFlow]);

  const blockTypes = [
    {
      blockType: 'html',
      name: intl.formatMessage(messages.sidebarAddTextButton),
    },
    {
      blockType: 'video',
      name: intl.formatMessage(messages.sidebarAddVideoButton),
    },
    {
      blockType: 'problem',
      name: intl.formatMessage(messages.sidebarAddProblemButton),
    },
    {
      blockType: 'itembank',
      name: intl.formatMessage(messages.sidebarAddProblemBankButton),
    },
    {
      blockType: 'drag-and-drop-v2',
      name: intl.formatMessage(messages.sidebarAddDragDropButton),
    },
    {
      blockType: 'openassessment',
      name: intl.formatMessage(messages.sidebarAddOpenResponseButton),
    },
  ];

  // The advanced-blocks page and the default page share the modals below, so
  // an editor opened from either page renders.
  const advancedPage = (
    <Stack>
      <Stack className="mb-2 text-primary-500" direction="horizontal" gap={1}>
        <Button
          className="text-primary-500"
          variant="tertiary"
          iconBefore={ChevronLeft}
          onClick={closeAdvancedPage}
        >
          <FormattedMessage {...messages.sidebarAddBackButton} />
        </Button>
        <Icon src={ChevronRight} />
        <FormattedMessage {...messages.sidebarAddAdvancedBlocksTitle} />
      </Stack>
      <Stack gap={2}>
        {templatesByType.advanced?.templates.map((advancedTypeObj) => (
          <BlockCardButton
            key={advancedTypeObj.category}
            blockType={advancedTypeObj.category}
            name={advancedTypeObj.displayName}
            onClick={() => handleSelection('advanced', advancedTypeObj.category)}
          />
        ))}
      </Stack>
    </Stack>
  );

  return (
    <>
      {isAdvancedPageOpen ? advancedPage : (
        <Stack gap={2}>
          {blockTypes.filter((blockTypeObj) => templatesByType[blockTypeObj.blockType]).map((blockTypeObj) => (
            <BlockCardButton
              {...blockTypeObj}
              key={blockTypeObj.blockType}
              templates={templatesByType[blockTypeObj.blockType].templates}
              onClick={() => handleSelection(blockTypeObj.blockType)}
              onClickTemplate={(boilerplateName: string) => handleSelection(blockTypeObj.blockType, boilerplateName)}
            />
          ))}
          {templatesByType.advanced?.templates?.length > 0 && (
            <BlockCardButton
              blockType="advanced"
              name={intl.formatMessage(messages.sidebarAddAdvancedButton)}
              onClick={showAdvancedPage}
              actionIcon={<Icon src={ChevronRight} />}
            />
          )}
        </Stack>
      )}
      <StandardModal
        title={intl.formatMessage(messages.videoPickerModalTitle)}
        isOpen={isVideoSelectorModalOpen}
        onClose={closeVideoSelectorModal}
        isOverflowVisible={false}
        size="xl"
      >
        <div className="selector-page">
          {/* The new block's id is always set before the modal opens. */}
          {newBlockId !== null && (
            <VideoSelectorPage
              blockId={newBlockId}
              courseId={courseId}
              onCancel={closeVideoSelectorModal}
              onSave={onXBlockSave}
            />
          )}
        </div>
      </StandardModal>
      {isXBlockEditorModalOpen && courseId && blockType && newBlockId && (
        <div className="editor-page">
          <EditorPage
            courseId={courseId}
            blockType={blockType}
            blockId={newBlockId}
            onCancel={onXBlockCancel}
            onSave={onXBlockSave}
            extraProps={editorExtraProps}
          />
        </div>
      )}
    </>
  );
};

/**
 * Tab of the add sidebar to add a content library in the unit
 *
 * Uses `ComponentPicker`
 */
const AddLibraryContent = () => {
  const { blockId } = useParams();

  if (blockId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing blockId.');
  }

  const handleCreateXBlock = useHandleCreateNewCourseXBlock({ blockId });

  const handleSelection = useCallback(async (selection: SelectedComponent) => {
    await handleCreateXBlock({
      type: COMPONENT_TYPES.libraryV2,
      category: selection.blockType,
      parentLocator: blockId,
      libraryContentKey: selection.usageKey,
    });
  }, [blockId]);

  return (
    <MultiLibraryProvider>
      <ComponentPicker
        showOnlyPublished
        extraFilter={['type = "library_block"']}
        visibleTabs={[ContentType.home]}
        FiltersComponent={SidebarFilters}
        onComponentSelected={handleSelection}
      />
    </MultiLibraryProvider>
  );
};

/**
 * Main component of the Add Sidebar for the unit page
 */
export const AddSidebar = () => {
  const intl = useIntl();
  const { blockId } = useParams();
  const { data: unitData } = useCourseUnitXBlockInfo(blockId);

  const {
    currentTabKey,
    setCurrentTabKey,
  } = useUnitSidebarContext();

  useEffect(() => {
    if (currentTabKey === undefined) {
      // Set default Tab key
      setCurrentTabKey('add-new');
    }
  }, []);

  return (
    <div>
      <SidebarTitle
        title={unitData?.displayName}
        icon={getItemIcon('unit')}
      />
      <SidebarContent>
        <SidebarSection>
          <Tabs
            id="unit-add-sidebar"
            className="mb-2 mx-n4.5 mx-n3.5"
            activeKey={currentTabKey}
            onSelect={setCurrentTabKey}
            mountOnEnter
          >
            <Tab
              eventKey="add-new"
              title={intl.formatMessage(messages.sidebarAddNewTab)}
            >
              <div className="mt-4">
                <AddNewContent />
              </div>
            </Tab>
            <Tab
              eventKey="add-existing"
              title={intl.formatMessage(messages.sidebarAddExistingTab)}
            >
              <div className="mt-4">
                <AddLibraryContent />
              </div>
            </Tab>
          </Tabs>
        </SidebarSection>
      </SidebarContent>
    </div>
  );
};
