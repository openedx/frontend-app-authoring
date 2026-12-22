import React, {
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { FormattedMessage, useIntl } from '@openedx/frontend-base';
import {
  ActionRow,
  Breadcrumb,
  Button,
  Card,
  Hyperlink,
  Icon,
  Stack,
  useToggle,
} from '@openedx/paragon';

import { tail, keyBy } from 'lodash';
import { useHref } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Loop } from '@openedx/paragon/icons';
import messages from './messages';
import previewChangesMessages from '@src/course-unit/preview-changes/messages';
import { invalidateLinksQuery, useEntityLinks } from './data/apiHooks';
import {
  SearchContextProvider,
  SearchKeywordsField,
  useSearchContext,
  BlockTypeLabel,
  Highlight,
  SearchSortWidget,
} from '@src/search-manager';
import { getItemIcon } from '@src/generic/block-type-utils';
import type { ContentHit } from '@src/search-manager/data/api';
import { SearchSortOption } from '@src/search-manager/data/api';
import Loading from '@src/generic/Loading';
import { useAcceptLibraryBlockChanges, useIgnoreLibraryBlockChanges } from '@src/course-unit/data/apiHooks';
import {
  LibraryPermissionNotice,
  PreviewLibraryXBlockChanges,
  LibraryChangesMessageData,
} from '@src/course-unit/preview-changes';
import LoadingButton from '@src/generic/loading-button';
import { ToastContext } from '@src/generic/toast-context';
import { useLoadOnScroll } from '@src/hooks';
import DeleteModal from '@src/generic/delete-modal/DeleteModal';
import { PublishableEntityLink } from './data/api';
import AlertError from '@src/generic/alert-error';
import NewsstandIcon from '@src/generic/NewsstandIcon';
import { useLibraryViewPermissions } from '@src/authz/hooks';
import { getAuthoringPath } from '@src/paths';

interface Props {
  courseId: string;
  readOnly: boolean;
}

interface ItemCardProps {
  info: ContentHit;
  itemType: 'component' | 'container';
  actions?: React.ReactNode;
  /** Shown between the item title and its location, e.g. a permission notice. */
  notice?: React.ReactNode;
  libraryName?: string;
}

const ItemCard: React.FC<ItemCardProps> = ({
  info,
  itemType,
  actions,
  notice,
  libraryName,
}) => {
  const intl = useIntl();
  const itemIcon = getItemIcon(info.blockType);
  const breadcrumbs = tail(info.breadcrumbs) as Array<{ displayName: string; usageKey: string; }>;

  // Where the item is used: the unit page for a component, the outline for a container. Both are pages of this app,
  // opened in a new tab by a plain anchor, so the href carries the router's basename.
  const itemPath = useMemo(() => {
    let key = info.usageKey;
    if (breadcrumbs?.length > 1) {
      key = breadcrumbs[breadcrumbs.length - 1].usageKey || key;
    }

    if (itemType === 'component') {
      return getAuthoringPath(`/course/${info.contextKey}/container/${key}`);
    }
    if (itemType === 'container') {
      const encodedKey = encodeURIComponent(key);
      return getAuthoringPath(`/course/${info.contextKey}?show=${encodedKey}`);
    }

    // istanbul ignore next
    return '';
  }, [info, itemType]);
  const itemHref = useHref(itemPath);

  return (
    <Card
      className="my-3 border-light-500 border shadow-none"
      orientation="horizontal"
    >
      <Card.Section className="py-3">
        <Stack direction="horizontal" gap={2}>
          <Stack direction="vertical" gap={1}>
            <Stack direction="horizontal" gap={1} className="micro text-gray-500">
              <Icon src={itemIcon} size="xs" />
              <BlockTypeLabel blockType={info.blockType} />
            </Stack>
            <Stack direction="horizontal" className="small" gap={1}>
              <strong>
                <Highlight text={info.formatted?.displayName ?? ''} />
              </strong>
            </Stack>
            {notice}
            <Stack direction="horizontal" className="micro" gap={3}>
              {libraryName && (
                <Stack direction="horizontal" gap={2}>
                  <Icon src={NewsstandIcon} size="xs" />
                  {libraryName}
                </Stack>
              )}
              {intl.formatMessage(messages.breadcrumbLabel)}
              <Hyperlink showLaunchIcon={false} destination={itemPath ? itemHref : ''} target="_blank">
                {info.blockType === 'chapter' ?
                  (
                    <div className="micro text-gray-700 border-bottom">
                      {intl.formatMessage(messages.viewSectionInCourseLabel)}
                    </div>
                  ) :
                  (
                    <Breadcrumb
                      className="micro text-gray-700 border-bottom"
                      ariaLabel={intl.formatMessage(messages.breadcrumbLabel)}
                      links={breadcrumbs.map((breadcrumb) => ({ label: breadcrumb.displayName }))}
                      spacer={<span className="custom-spacer">/</span>}
                      linkAs="span"
                    />
                  )}
              </Hyperlink>
            </Stack>
          </Stack>
          {actions}
        </Stack>
      </Card.Section>
    </Card>
  );
};

const ItemReviewList = ({
  outOfSyncItems,
  readOnly,
}: {
  outOfSyncItems: PublishableEntityLink[];
  readOnly: boolean;
}) => {
  const intl = useIntl();
  const { showToast } = useContext(ToastContext);
  const [blockData, setBlockData] = useState<LibraryChangesMessageData | undefined>(undefined);
  // ignore changes confirmation modal toggle.
  const [isConfirmModalOpen, openConfirmModal, closeConfirmModal] = useToggle(false);
  // Toggle preview changes modal
  const [isPreviewModalOpen, openPreviewModal, closePreviewModal] = useToggle(false);
  const acceptChangesMutation = useAcceptLibraryBlockChanges();
  const ignoreChangesMutation = useIgnoreLibraryBlockChanges();

  const {
    hits,
    isPending: isIndexDataPending,
    hasError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useSearchContext();

  useLoadOnScroll(
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    true,
  );

  const outOfSyncItemsByKey = useMemo(
    () => keyBy(outOfSyncItems, 'downstreamUsageKey'),
    [outOfSyncItems],
  );

  // The links query refetches before the search index query does. Drop hits
  // that are no longer ready to sync, so their card does not stay on screen
  // (with an active "Update" button) until the search results catch up.
  const downstreamInfo = (hits as ContentHit[]).filter(
    (hit) => outOfSyncItemsByKey[hit.usageKey],
  );
  const queryClient = useQueryClient();

  // Library updates can only be reviewed with permission to view the source library.
  const libraryKeys = useMemo(
    () => [...new Set(outOfSyncItems.map((link) => link.upstreamContextKey))],
    [outOfSyncItems],
  );
  const {
    data: libraryViewPermissions,
    isLoading: isLoadingLibraryPermissions,
  } = useLibraryViewPermissions(libraryKeys);
  const canViewSourceLibrary = (usageKey: string) =>
    !!libraryViewPermissions?.[outOfSyncItemsByKey[usageKey]?.upstreamContextKey];

  const setSelectedBlockData = useCallback((info: ContentHit) => {
    setBlockData({
      displayName: info.displayName,
      downstreamBlockId: info.usageKey,
      upstreamBlockId: outOfSyncItemsByKey[info.usageKey].upstreamKey,
      upstreamBlockVersionSynced: outOfSyncItemsByKey[info.usageKey].versionSynced,
      isContainer: info.blockType === 'vertical' || info.blockType === 'sequential' || info.blockType === 'chapter',
      blockType: info.blockType,
      isLocallyModified: outOfSyncItemsByKey[info.usageKey].downstreamIsModified,
    });
  }, [outOfSyncItemsByKey]);

  // Show preview changes on review
  const onReview = useCallback((info: ContentHit) => {
    setSelectedBlockData(info);
    openPreviewModal();
  }, [setSelectedBlockData, openPreviewModal]);

  const onIgnoreClick = useCallback((info: ContentHit) => {
    setSelectedBlockData(info);
    openConfirmModal();
  }, [setSelectedBlockData, openConfirmModal]);

  const reloadLinks = useCallback((usageKey: string) => {
    const courseKey = outOfSyncItemsByKey[usageKey].downstreamContextKey;
    invalidateLinksQuery(queryClient, courseKey);
  }, [outOfSyncItemsByKey]);

  const postChange = (accept: boolean) => {
    // istanbul ignore if: this should never happen
    if (!blockData) {
      return;
    }
    reloadLinks(blockData.downstreamBlockId);
    if (accept) {
      showToast(intl.formatMessage(
        messages.updateSingleBlockSuccess,
        { name: blockData.displayName },
      ));
    } else {
      showToast(intl.formatMessage(
        messages.ignoreSingleBlockSuccess,
        { name: blockData.displayName },
      ));
    }
  };

  const updateBlock = useCallback(async (info: ContentHit) => {
    try {
      const { downstreamContextKey, downstreamIsModified } = outOfSyncItemsByKey[info.usageKey];
      await acceptChangesMutation.mutateAsync({
        blockId: info.usageKey,
        overrideCustomizations: info.blockType === 'html' && downstreamIsModified,
      });
      showToast(intl.formatMessage(
        messages.updateSingleBlockSuccess,
        { name: info.displayName },
      ));
      // Wait for the ready-to-sync links to refetch before resolving, so the
      // LoadingButton stays pending (and disabled) until the synced item drops
      // out of the list. Resolving right after the sync left the old card on
      // screen with an active "Update" button, and a second click sent a
      // duplicate sync request.
      await invalidateLinksQuery(queryClient, downstreamContextKey);
    } catch {
      showToast(intl.formatMessage(previewChangesMessages.acceptChangesFailure));
    }
  }, [outOfSyncItemsByKey]);

  const ignoreBlock = useCallback(async () => {
    // istanbul ignore if: this should never happen
    if (!blockData) {
      return;
    }
    try {
      await ignoreChangesMutation.mutateAsync({
        blockId: blockData.downstreamBlockId,
      });
      reloadLinks(blockData.downstreamBlockId);
      showToast(intl.formatMessage(
        messages.ignoreSingleBlockSuccess,
        { name: blockData.displayName },
      ));
    } catch {
      showToast(intl.formatMessage(previewChangesMessages.ignoreChangesFailure));
    } finally {
      closeConfirmModal();
    }
  }, [blockData]);

  const renderActions = (info: ContentHit) => (
    <ActionRow>
      <Button
        size="sm"
        variant="outline-primary border-light-300"
        onClick={() => onReview(info)}
        iconBefore={Loop}
        className="mr-2"
      >
        <FormattedMessage {...messages.cardReviewContentBtn} />
      </Button>
      {!readOnly && (
        <>
          <span className="border border-dark py-3 ml-4 mr-3" />
          <Button
            variant="tertiary"
            size="sm"
            onClick={() => onIgnoreClick(info)}
          >
            <FormattedMessage {...messages.cardIgnoreContentBtn} />
          </Button>
          <LoadingButton
            label={intl.formatMessage(messages.cardUpdateContentBtn)}
            variant="primary"
            size="sm"
            onClick={() => updateBlock(info)}
            className="rounded-0"
          />
        </>
      )}
    </ActionRow>
  );

  if (isIndexDataPending) {
    return <Loading />;
  }

  if (hasError) {
    return <AlertError error={intl.formatMessage(messages.genericErrorMessage)} />;
  }

  return (
    <>
      {downstreamInfo?.map((info) => (
        <ItemCard
          key={info.usageKey}
          info={info}
          itemType={outOfSyncItemsByKey[info.usageKey]?.upstreamType}
          libraryName={outOfSyncItemsByKey[info.usageKey]?.upstreamContextTitle}
          actions={canViewSourceLibrary(info.usageKey) ? renderActions(info) : undefined}
          notice={!isLoadingLibraryPermissions && !canViewSourceLibrary(info.usageKey) && (
            <LibraryPermissionNotice
              className="small my-2.5 py-2.5 px-3"
              message={previewChangesMessages.reviewItemLibraryPermissionNotice}
            />
          )}
        />
      ))}
      {blockData && (
        <PreviewLibraryXBlockChanges
          blockData={blockData}
          isModalOpen={isPreviewModalOpen}
          closeModal={closePreviewModal}
          postChange={postChange}
        />
      )}
      <DeleteModal
        isOpen={isConfirmModalOpen}
        close={closeConfirmModal}
        variant="warning"
        title={intl.formatMessage(previewChangesMessages.confirmationTitle)}
        description={intl.formatMessage(previewChangesMessages.confirmationDescription)}
        onDeleteSubmit={ignoreBlock}
        btnLabel={intl.formatMessage(previewChangesMessages.confirmationConfirmBtn)}
      />
    </>
  );
};

const ReviewTabContent = ({ courseId, readOnly }: Props) => {
  const intl = useIntl();
  const {
    data: outOfSyncItems,
    isPending: isSyncItemsLoading,
    isError,
    error,
  } = useEntityLinks({
    courseId,
    readyToSync: true,
    useTopLevelParents: true,
  });

  const downstreamKeys = useMemo(
    () => outOfSyncItems?.map(link => link.downstreamUsageKey),
    [outOfSyncItems],
  );

  const disableSortOptions = [
    SearchSortOption.RELEVANCE,
    SearchSortOption.OLDEST,
    SearchSortOption.NEWEST,
    SearchSortOption.RECENTLY_PUBLISHED,
  ];

  if (isSyncItemsLoading) {
    return <Loading />;
  }

  if (isError) {
    return <AlertError error={error} />;
  }

  return (
    <SearchContextProvider
      indexType="course"
      extraFilter={[`context_key = "${courseId}"`, `usage_key IN ["${downstreamKeys?.join('","')}"]`]}
      skipUrlUpdate
      skipBlockTypeFetch
    >
      <ActionRow>
        <SearchKeywordsField
          placeholder={intl.formatMessage(messages.searchPlaceholder)}
        />
        <SearchSortWidget disableOptions={disableSortOptions} />
        <ActionRow.Spacer />
      </ActionRow>
      <ItemReviewList
        outOfSyncItems={outOfSyncItems}
        readOnly={readOnly}
      />
    </SearchContextProvider>
  );
};

export default ReviewTabContent;
