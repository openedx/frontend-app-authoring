import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { FormattedMessage, useIntl, getSiteConfig } from '@openedx/frontend-base';
import { useSearchParams } from 'react-router-dom';
import {
  Dropdown,
  Form,
  Hyperlink,
  Icon,
  IconButton,
  IconButtonWithTooltip,
  Stack,
  useToggle,
} from '@openedx/paragon';
import {
  MoreVert as MoveVertIcon,
  EditOutline as EditIcon,
  Sync as SyncIcon,
} from '@openedx/paragon/icons';
import { useContentTagsCount } from '@src/generic/data/apiHooks';

import TagCount from '@src/generic/tag-count';
import { useEscapeClick } from '@src/hooks';
import { XBlockActions } from '@src/data/types';
import { useUpdateCourseBlockName } from '@src/course-outline/data/apiHooks';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getTagsPermissions, getPagesAndResourcesPermissions } from '@src/authz/permissionHelpers';
import { ITEM_BADGE_STATUS } from '../constants';
import { scrollToElement } from '../utils';
import CardStatus from './CardStatus';
import messages from './messages';
import { getAuthoringConfig } from '@src/config';
import { useOutlineSidebarContext } from '../outline-sidebar/OutlineSidebarContext';

interface CardHeaderProps {
  title: string;
  status: string;
  cardId: string;
  hasChanges: boolean;
  onClickPublish: () => void;
  onClickConfigure: () => void;
  onClickDelete: () => void;
  renameSectionId?: string;
  renameSubsectionId?: string;
  onClickUnlink: () => void;
  onClickDuplicate: () => void;
  onClickMoveUp: () => void;
  onClickMoveDown: () => void;
  onClickCopy?: () => void;
  onClickCard?: (e: React.MouseEvent) => void;
  onClickManageTags?: () => void;
  titleComponent: ReactNode;
  namePrefix: string;
  proctoringExamConfigurationLink?: string;
  actions: XBlockActions;
  isVertical?: boolean;
  isSequential?: boolean;
  discussionEnabled?: boolean;
  discussionsSettings?: {
    providerType: string;
    enableGradedUnits: boolean;
  };
  parentInfo?: {
    graded: boolean;
    isTimeLimited?: boolean;
  };
  // An optional component that is rendered before the dropdown. This is used by the Subsection
  // and Unit card components to render their plugin slots.
  extraActionsComponent?: ReactNode;
  onClickSync?: () => void;
  readyToSync?: boolean;
}

const CardHeader = ({
  title,
  status,
  cardId,
  hasChanges,
  onClickPublish,
  onClickConfigure,
  onClickDelete,
  renameSectionId,
  renameSubsectionId,
  onClickUnlink,
  onClickDuplicate,
  onClickMoveUp,
  onClickMoveDown,
  onClickCopy,
  onClickCard,
  onClickManageTags,
  titleComponent,
  namePrefix,
  actions,
  isVertical,
  isSequential,
  proctoringExamConfigurationLink,
  discussionEnabled,
  discussionsSettings,
  parentInfo,
  extraActionsComponent,
  onClickSync,
  readyToSync,
}: CardHeaderProps) => {
  const intl = useIntl();
  const [searchParams] = useSearchParams();
  const [titleValue, setTitleValue] = useState(title);
  const cardHeaderRef = useRef(null);
  const { setCurrentPageKey } = useOutlineSidebarContext();

  const openManageTagsDrawer = useCallback(() => {
    setCurrentPageKey('align');
    onClickManageTags?.();
  }, [setCurrentPageKey, cardId]);
  const { courseId, canEditCourseContent, canPublishCourseContent } = useCourseAuthoringContext();
  const { canManageTags, canManagePagesAndResources } = useCourseUserPermissions(courseId, {
    ...getTagsPermissions(courseId),
    ...getPagesAndResourcesPermissions(courseId),
  });

  const [isFormOpen, openForm, closeForm] = useToggle(false);
  // Set true by any Escape keydown handler; checked in handleEditSubmit
  // to prevent blur-after-Escape from saving the dirty titleValue.
  const escapeCancelledRef = useRef(false);
  // Set true on any pointerdown while the form is open.
  // Lets handleEditSubmit distinguish real clicks (save) from
  // programmatic/layout blurs (CDP Escape, window defocus — do not save).
  const hasPointerInteractionRef = useRef(false);

  // Use studio url as base if proctoringExamConfigurationLink is a relative link
  const fullProctoringExamConfigurationLink = () => (
    proctoringExamConfigurationLink && new URL(proctoringExamConfigurationLink, getSiteConfig().cmsBaseUrl).href
  );

  const isDisabledPublish = (status === ITEM_BADGE_STATUS.live
    || status === ITEM_BADGE_STATUS.publishedNotLive) && !hasChanges;

  const { data: contentTagCount } = useContentTagsCount(cardId);

  const onEditClick = () => {
    escapeCancelledRef.current = false;
    hasPointerInteractionRef.current = false;
    openForm();
  };

  const onConfigureClick = () => {
    onClickConfigure();
  };

  useEffect(() => {
    const locatorId = searchParams.get('show');
    if (!locatorId) {
      return;
    }

    if (cardHeaderRef.current && locatorId === cardId) {
      scrollToElement(cardHeaderRef.current);
    }
  }, []);

  const showDiscussionsEnabledBadge = isVertical
    && !parentInfo?.isTimeLimited
    && discussionEnabled
    && discussionsSettings?.providerType === 'openedx'
    && (
      discussionsSettings?.enableGradedUnits
      || (!discussionsSettings?.enableGradedUnits && !parentInfo?.graded)
    );

  useEscapeClick({
    onEscape: /* istanbul ignore next: escape-to-cancel, keyboard event only */ () => {
      escapeCancelledRef.current = true;
      setTitleValue(title);
      closeForm();
    },
    dependency: [title],
  });

  /**
   * Capture-phase pointerdown listener on document.
   * Sets hasPointerInteractionRef so handleEditSubmit can distinguish
   * real clicks (save) from programmatic blurs (no pointer — do not save).
   */
  useEffect(() => {
    if (!isFormOpen) { return undefined; }
    const onPointerDown = () => {
      hasPointerInteractionRef.current = true;
    };
    document.addEventListener('pointerdown', onPointerDown, { capture: true });
    return () => document.removeEventListener('pointerdown', onPointerDown, { capture: true });
  }, [isFormOpen]);

  const editMutation = useUpdateCourseBlockName(courseId);

  /**
   * Handles form submission on blur, Enter, or Escape cleanup.
   *
   * - Escape path: escapeCancelledRef set true by keydown layers → close without saving.
   * - Programmatic/layout blur path: blur event with neither a relatedTarget
   *   nor a prior pointerdown is treated as a phantom blur (CDP Escape, window
   *   defocus, etc.) → close without saving.
   * - Real blur path: user clicked/tabbed elsewhere → save if title changed.
   * - Enter path: save if title changed.
   */
  const handleEditSubmit = useCallback((event?: React.FocusEvent<HTMLInputElement>) => {
    // 1. Escape key guard — escapeCancelledRef set by Escape keydown handlers
    if (escapeCancelledRef.current) {
      closeForm();
      return;
    }

    // 2. Phantom blur guard: blur without a preceding pointerdown AND
    //    without a usable relatedTarget (Tab to next element provides one)
    //    is treated as programmatic/layout blur (CDP Escape, window defocus).
    //    Close without saving — never mutate on a phantom blur.
    if (event && !hasPointerInteractionRef.current) {
      const rt = event.relatedTarget;
      if (!rt || rt === document.body) {
        closeForm();
        return;
      }
    }

    // 3. Normal save or close (Enter call without event, Tab-away blur,
    //    or real user blur with pointerdown)
    if (title !== titleValue) {
      editMutation.mutate({
        itemId: cardId,
        displayName: titleValue,
        subsectionId: renameSubsectionId,
        sectionId: renameSectionId,
      }, {
        onSettled: () => closeForm(),
      });
    } else {
      closeForm();
    }
  }, [title, titleValue, cardId, editMutation, hasPointerInteractionRef, closeForm]);

  return (
    <>
      {
        /* This is a special case; we can skip accessibility here (tabbing and select with keyboard) since the
        `SortableItem` component handles that for the whole `{Container}Card`.
        This `onClick` allows the user to select the Card by clicking on white areas of this component. */
      }
      <div // eslint-disable-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
        className="item-card-header"
        data-testid={`${namePrefix}-card-header`}
        ref={cardHeaderRef}
        onClick={onClickCard}
      >
        {isFormOpen ?
          (
            <Form.Group className="m-0 w-75">
              <Form.Control
                data-testid={`${namePrefix}-edit-field`}
                ref={(e) => e && e.focus()}
                value={titleValue}
                name="displayName"
                onChange={(e) => setTitleValue(e.target.value)}
                aria-label={intl.formatMessage(messages.editFieldAriaLabel)}
                onBlur={handleEditSubmit}
                onKeyDown={/* istanbul ignore next: Enter/space/Escape keyboard handlers, inline lambda */ (e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    escapeCancelledRef.current = true;
                    setTitleValue(title);
                    closeForm();
                  } else if (e.key === 'Enter') {
                    escapeCancelledRef.current = false;
                    handleEditSubmit();
                  } else if (e.key === ' ') {
                    // Avoid passing propagation to the `SortableItem` in the card,
                    // which executes a `preventDefault`. If propagation is not prevented,
                    // spaces cannot be added to names.
                    e.stopPropagation();
                  }
                }}
                disabled={editMutation.isPending}
              />
            </Form.Group>
          ) :
          (
            <Stack direction="horizontal" gap={2}>
              {titleComponent}
              {canEditCourseContent &&
                (
                  <IconButtonWithTooltip
                    className="item-card-button-icon"
                    data-testid={`${namePrefix}-edit-button`}
                    alt={intl.formatMessage(messages.altButtonRename)}
                    tooltipContent={
                      <div>
                        <FormattedMessage {...messages.altButtonRename} />
                      </div>
                    }
                    iconAs={EditIcon}
                    onClick={onEditClick}
                    disabled={editMutation.isPending}
                  />
                )}
            </Stack>
          )}
        <div className="ml-auto d-flex">
          {(isVertical || isSequential) && (
            <CardStatus status={status} showDiscussionsEnabledBadge={showDiscussionsEnabledBadge || false} />
          )}
          {getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES === 'true' && canManageTags && !!contentTagCount && (
            <TagCount count={contentTagCount} onClick={openManageTagsDrawer} />
          )}
          {extraActionsComponent}
          {readyToSync && (
            <IconButtonWithTooltip
              data-testid={`${namePrefix}-sync-button`}
              alt={intl.formatMessage(messages.readyToSyncButtonAlt)}
              iconAs={SyncIcon}
              tooltipContent={
                <div>
                  <FormattedMessage {...messages.readyToSyncButtonAlt} />
                </div>
              }
              onClick={onClickSync}
            />
          )}
          {canEditCourseContent && (
            <Dropdown data-testid={`${namePrefix}-card-header__menu`}>
              <Dropdown.Toggle
                className="item-card-header__menu"
                id={`${namePrefix}-card-header__menu`}
                data-testid={`${namePrefix}-card-header__menu-button`}
                as={IconButton}
                src={MoveVertIcon}
                alt={`${namePrefix}-card-header__menu`}
                iconAs={Icon}
              />
              <Dropdown.Menu>
                {isSequential && proctoringExamConfigurationLink && canManagePagesAndResources && (
                  <Dropdown.Item
                    as={Hyperlink}
                    target="_blank"
                    destination={fullProctoringExamConfigurationLink()}
                    href={fullProctoringExamConfigurationLink()}
                    externalLinkTitle={intl.formatMessage(messages.proctoringLinkTooltip)}
                  >
                    <FormattedMessage {...messages.menuProctoringLinkText} />
                  </Dropdown.Item>
                )}
                {canPublishCourseContent &&
                  (
                    <Dropdown.Item
                      data-testid={`${namePrefix}-card-header__menu-publish-button`}
                      disabled={isDisabledPublish}
                      onClick={onClickPublish}
                    >
                      <FormattedMessage {...messages.menuPublish} />
                    </Dropdown.Item>
                  )}
                <Dropdown.Item
                  data-testid={`${namePrefix}-card-header__menu-configure-button`}
                  disabled={editMutation.isPending}
                  onClick={onConfigureClick}
                >
                  <FormattedMessage {...messages.menuConfigure} />
                </Dropdown.Item>
                {getAuthoringConfig().ENABLE_TAGGING_TAXONOMY_PAGES === 'true' && canManageTags && (
                  <Dropdown.Item
                    data-testid={`${namePrefix}-card-header__menu-manage-tags-button`}
                    disabled={editMutation.isPending}
                    onClick={openManageTagsDrawer}
                  >
                    <FormattedMessage {...messages.menuManageTags} />
                  </Dropdown.Item>
                )}

                {isVertical && (
                  <Dropdown.Item onClick={onClickCopy}>
                    <FormattedMessage {...messages.menuCopy} />
                  </Dropdown.Item>
                )}
                {actions.duplicable && (
                  <Dropdown.Item
                    data-testid={`${namePrefix}-card-header__menu-duplicate-button`}
                    onClick={onClickDuplicate}
                  >
                    <FormattedMessage {...messages.menuDuplicate} />
                  </Dropdown.Item>
                )}
                {actions.draggable && (
                  <>
                    <Dropdown.Item
                      data-testid={`${namePrefix}-card-header__menu-move-up-button`}
                      onClick={onClickMoveUp}
                      disabled={!actions.allowMoveUp}
                    >
                      <FormattedMessage {...messages.menuMoveUp} />
                    </Dropdown.Item>
                    <Dropdown.Item
                      data-testid={`${namePrefix}-card-header__menu-move-down-button`}
                      onClick={onClickMoveDown}
                      disabled={!actions.allowMoveDown}
                    >
                      <FormattedMessage {...messages.menuMoveDown} />
                    </Dropdown.Item>
                  </>
                )}
                {((actions.unlinkable ?? null) !== null || actions.deletable) && <Dropdown.Divider />}
                {(actions.unlinkable ?? null) !== null && (
                  <Dropdown.Item
                    data-testid={`${namePrefix}-card-header__menu-unlink-button`}
                    onClick={onClickUnlink}
                    disabled={!actions.unlinkable}
                    className="allow-hover-on-disabled"
                    title={!actions.unlinkable ? intl.formatMessage(messages.menuUnlinkDisabledTooltip) : undefined}
                  >
                    <FormattedMessage {...messages.menuUnlink} />
                  </Dropdown.Item>
                )}
                {actions.deletable && (
                  <Dropdown.Item
                    data-testid={`${namePrefix}-card-header__menu-delete-button`}
                    onClick={onClickDelete}
                  >
                    <FormattedMessage {...messages.menuDelete} />
                  </Dropdown.Item>
                )}
              </Dropdown.Menu>
            </Dropdown>
          )}
        </div>
      </div>
    </>
  );
};

export default CardHeader;
