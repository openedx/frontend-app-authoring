import { useContext, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useParams } from 'react-router-dom';
import { FormattedMessage, useIntl, getSiteConfig } from '@openedx/frontend-base';
import {
  Stack,
  Container,
  Alert,
  Layout,
  Button,
  DataTable,
} from '@openedx/paragon';

import { useCourseDetails } from '@src/course-outline/data/apiHooks';
import SubHeader from '@src/generic/sub-header/SubHeader';
import {
  ArrowForward,
  CheckCircle,
  Info,
  WarningFilled,
} from '@openedx/paragon/icons';
import Loading from '@src/generic/Loading';
import { ToastContext } from '@src/generic/toast-context';
import { Paragraph } from '@src/utils';
import { useBulkModulestoreMigrate, useModulestoreMigrationStatus } from '@src/data/apiHooks';
import { useGetContentHits } from '@src/search-manager';
import { ContainerType, getBlockType } from '@src/generic/key-utils';
import { getAuthoringPath } from '@src/paths';

import messages from './messages';
import { SummaryCard } from './stepper/SummaryCard';
import { HelpSidebar } from './HelpSidebar';
import { useLibraryContext } from '../common/context/LibraryContext';
import { useMigrationBlocksInfo } from '../data/apiHooks';

/** The document title of a finished import: the page's own, with how the import ended. */
const ImportStatusTitle = ({ importStatus }: { importStatus: string; }) => {
  const intl = useIntl();
  const { libraryData } = useLibraryContext();
  return (
    <Helmet>
      <title>
        {intl.formatMessage(messages.importStatusDocumentTitle, {
          libraryTitle: libraryData?.title || '',
          importStatus,
          siteName: getSiteConfig().siteName,
        })}
      </title>
    </Helmet>
  );
};

const ImportDetailsContent = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const [enableRefeshState, setEnableRefreshState] = useState(true);
  const { libraryId } = useLibraryContext();
  const { courseId, migrationTaskId } = useParams();
  const { showToast } = useContext(ToastContext);
  const [disableReimport, setDisableReimport] = useState(false);

  // Using bulk migrate as it allows us to create collection automatically
  // TODO: Modify single migration API to allow create collection
  const migrate = useBulkModulestoreMigrate();

  if (libraryId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing libraryId.');
  }
  if (migrationTaskId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing migrationId.');
  }

  const {
    data: courseDetails,
    isPending: isPendingCourseDetails,
  } = useCourseDetails(courseId);
  const {
    data: migrationStatusData,
    isPaused: isPendingMigrationStatusData,
  } = useModulestoreMigrationStatus(migrationTaskId, enableRefeshState ? 1000 : false);
  // Get the first migration, because the courses are imported one by one
  const courseImportDetails = migrationStatusData?.parameters?.[0];

  const {
    data: migrationBlockInfo,
    isPending: isPendingMigrationBlockInfo,
    refetch: refetchMigrationBlockInfo,
  } = useMigrationBlocksInfo(
    libraryId,
    undefined,
    undefined,
    migrationTaskId,
    migrationStatusData?.state !== 'Failed',
  );

  const isPending = isPendingCourseDetails || isPendingMigrationStatusData || isPendingMigrationBlockInfo;

  // Build migration summary using the migration blocks info
  const {
    migrationSummary,
    unsupportedBlockIds,
  } = useMemo(() => {
    const counts: MigrationSummary = {
      totalBlocks: 0,
      sections: 0,
      subsections: 0,
      units: 0,
      components: 0,
      unsupported: 0,
    };
    const resultUnsupportedIds: string[] = [];

    if (!migrationBlockInfo) {
      return {
        migrationSummary: counts,
        unsupportedBlockIds: resultUnsupportedIds,
      };
    }

    for (const block of migrationBlockInfo) {
      if (!block.targetKey) {
        // The migrations of this block is failed
        counts.unsupported += 1;
        resultUnsupportedIds.push(block.sourceKey);
      } else {
        counts.totalBlocks += 1;
        const blockType = getBlockType(block.sourceKey);
        switch (blockType) {
          case ContainerType.Chapter:
            counts.sections += 1;
            break;
          case ContainerType.Sequential:
            counts.subsections += 1;
            break;
          case ContainerType.Vertical:
            counts.units += 1;
            break;
          default:
            counts.components += 1;
        }
      }
    }

    return {
      migrationSummary: counts,
      unsupportedBlockIds: resultUnsupportedIds,
    };
  }, [migrationBlockInfo]);

  // Calculate current migration status
  let migrationStatus = 'In Progress';
  if (migrationStatusData?.state === 'Failed') {
    // The entire task has failed
    migrationStatus = 'Failed';
  } else if (migrationStatusData?.state === 'Succeeded') {
    // refetch migrationBlockInfo data once the import is complete
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    refetchMigrationBlockInfo();
    // Currently, bulk migrate is being used to migrate courses because
    // it has the ability to create collections.
    // In bulk migration, the task may succeed, but each migration may fail.
    // This checks whether the course migration has failed.
    // TODO: Update this code when using simple migration
    if (courseImportDetails?.isFailed) {
      migrationStatus = 'Failed';
    } else if (migrationSummary.unsupported !== 0) {
      migrationStatus = 'Partial Succeeded';
    } else {
      migrationStatus = 'Succeeded';
    }
  }

  // Fetch unsupported blocks usage_key information from meilisearch index.
  const { data: unsupportedBlocksData } = useGetContentHits(
    [
      `usage_key IN [${unsupportedBlockIds.map(k => `"${k}"`).join(',')}]`,
    ],
    'course',
    (unsupportedBlockIds.length || 0) > 0,
    ['usage_key', 'block_type', 'display_name'],
    unsupportedBlockIds.length,
    true,
  );

  // Build the data for the reasons for failed imports
  const unsupportedTableData = useMemo(() => {
    if (!migrationBlockInfo || !unsupportedBlocksData) {
      return [];
    }

    const reasons = migrationBlockInfo.reduce((result, block) => ({
      ...result,
      [block.sourceKey]: block.unsupportedReason || '',
    }), {} as Record<string, string>);

    return unsupportedBlocksData.hits.map(block => ({
      blockName: block.display_name,
      blockType: block.block_type,
      reason: reasons[block.usage_key],
    }));
  }, [migrationBlockInfo, unsupportedBlocksData]);

  // In any state other than "in progress", it is no longer necessary
  // to keep refreshing the task status.
  if (enableRefeshState && migrationStatus !== 'In Progress') {
    setEnableRefreshState(false);
  }

  const collectionLink = () => {
    let libUrl = `/library/${libraryId}`;
    if (courseImportDetails?.targetCollection?.key) {
      libUrl += `/collection/${courseImportDetails.targetCollection.key}`;
    }
    return getAuthoringPath(libUrl);
  };

  const handleImportCourse = async () => {
    if (!courseId || !courseImportDetails || !courseDetails || !migrationStatusData) {
      return;
    }

    setDisableReimport(true);

    try {
      const newMigrationTask = await migrate.mutateAsync({
        sources: [courseId!],
        target: libraryId,
        createCollections: true,
        repeatHandlingStrategy: 'fork',
        compositionLevel: 'section',
      });
      navigate(`../import/${courseImportDetails.source}/${newMigrationTask.uuid}`);
      setDisableReimport(false);
    } catch {
      showToast(intl.formatMessage(messages.importCourseCompleteFailedToastMessage, {
        courseName: courseDetails.title,
      }));
      setDisableReimport(false);
    }
  };

  if (isPending || !courseImportDetails) {
    return <Loading />;
  }

  if (migrationStatus === 'Succeeded') {
    return (
      <Stack gap={3}>
        <ImportStatusTitle importStatus={intl.formatMessage(messages.importSuccessfulAlertTitle)} />
        <Alert
          variant="success"
          icon={CheckCircle}
          stacked
          actions={[
            <Button
              key="view-content"
              variant="outline-primary"
              iconAfter={ArrowForward}
              onClick={() => navigate(collectionLink())}
            >
              <FormattedMessage {...messages.viewImportedContentButton} />
            </Button>,
          ]}
        >
          <Alert.Heading>
            <FormattedMessage {...messages.importSuccessfulAlertTitle} />
          </Alert.Heading>
          <p>
            <FormattedMessage
              {...messages.importSuccessfulAlertBody}
              values={{
                courseName: courseDetails?.title,
                collectionName: courseImportDetails.targetCollection?.title,
              }}
            />
          </p>
        </Alert>
        <h4>
          <FormattedMessage {...messages.importSummaryTitle} />
        </h4>
        <SummaryCard
          totalBlocks={migrationSummary.totalBlocks}
          totalComponents={migrationSummary.components}
          sections={migrationSummary.sections}
          subsections={migrationSummary.subsections}
          units={migrationSummary.units}
          unsupportedBlocks={migrationSummary.unsupported}
          isPending={isPendingMigrationBlockInfo}
        />
        <p>
          <FormattedMessage
            {...messages.importSuccessfulBody}
            values={{
              courseName: courseDetails?.title,
            }}
          />
        </p>
      </Stack>
    );
  }
  if (migrationStatus === 'Failed') {
    return (
      <Stack gap={3}>
        <ImportStatusTitle importStatus={intl.formatMessage(messages.importFailedAlertTitle)} />
        <Alert
          variant="danger"
          icon={Info}
          stacked
          actions={[
            <Button
              key="retry-btn"
              variant="outline-primary"
              iconAfter={ArrowForward}
              onClick={handleImportCourse}
              disabled={disableReimport}
            >
              <FormattedMessage {...messages.importFailedRetryImportButton} />
            </Button>,
          ]}
        >
          <Alert.Heading>
            <FormattedMessage {...messages.importFailedAlertTitle} />
          </Alert.Heading>
          <p>
            <FormattedMessage
              {...messages.importFailedAlertBody}
              values={{
                courseName: courseDetails?.title,
              }}
            />
          </p>
        </Alert>
        <h4>
          <FormattedMessage {...messages.importFailedDetailsSectionTitle} />
        </h4>
        <p>
          <FormattedMessage {...messages.importFailedDetailsSectionBody} />
        </p>
      </Stack>
    );
  }
  if (migrationStatus === 'Partial Succeeded') {
    return (
      <Stack gap={3}>
        <ImportStatusTitle importStatus={intl.formatMessage(messages.importPartialAlertTitle)} />
        <Alert
          variant="warning"
          icon={WarningFilled}
          stacked
          actions={[
            <Button
              key="view-content"
              variant="outline-primary"
              iconAfter={ArrowForward}
              onClick={() => navigate(collectionLink())}
            >
              <FormattedMessage {...messages.viewImportedContentButton} />
            </Button>,
          ]}
        >
          <Alert.Heading>
            <FormattedMessage {...messages.importPartialAlertTitle} />
          </Alert.Heading>
          <p>
            <FormattedMessage
              {...messages.importPartialAlertBody}
              values={{
                courseName: courseDetails?.title,
                collectionName: courseImportDetails.targetCollection?.title,
              }}
            />
          </p>
        </Alert>
        <h4>
          <FormattedMessage {...messages.importSummaryTitle} />
        </h4>
        <SummaryCard
          totalBlocks={migrationSummary.totalBlocks}
          totalComponents={migrationSummary.components}
          sections={migrationSummary.sections}
          subsections={migrationSummary.subsections}
          units={migrationSummary.units}
          unsupportedBlocks={migrationSummary.unsupported}
          isPending={isPendingMigrationBlockInfo}
        />
        <div>
          <FormattedMessage
            {...messages.importPartialBody}
            values={{
              percentage: Math.floor(
                (migrationSummary.totalBlocks * 100) / (migrationSummary.totalBlocks + migrationSummary.unsupported),
              ),
              courseName: courseDetails?.title,
              p: Paragraph,
            }}
          />
        </div>
        {!isPendingMigrationBlockInfo && unsupportedTableData && (
          <DataTable
            isPaginated
            initialState={{
              pageSize: 10,
            }}
            itemCount={unsupportedTableData.length}
            columns={[
              {
                Header: intl.formatMessage(messages.importPartialReasonTableBlockName),
                accessor: 'blockName',
              },
              {
                Header: intl.formatMessage(messages.importPartialReasonTableBlockType),
                accessor: 'blockType',
              },
              {
                Header: intl.formatMessage(messages.importPartialReasonTableReason),
                accessor: 'reason',
              },
            ]}
            data={unsupportedTableData}
          >
            <DataTable.Table />
            <DataTable.TableFooter />
          </DataTable>
        )}
      </Stack>
    );
  }

  return (
    // In Progress
    <Stack gap={3}>
      <h4>
        <FormattedMessage {...messages.importInProgressTitle} />
      </h4>
      <p>
        <FormattedMessage
          {...messages.importInProgressBody}
          values={{
            courseName: courseDetails?.title,
          }}
        />
      </p>
      <h4>
        <FormattedMessage {...messages.importSummaryTitle} />
      </h4>
      <SummaryCard isPending />
      <div className="w-100 d-flex justify-content-end">
        <Button
          variant="outline-primary"
          iconAfter={ArrowForward}
          disabled
        >
          <FormattedMessage {...messages.viewImportedContentButton} />
        </Button>
      </div>
    </Stack>
  );
};

export interface MigrationSummary {
  totalBlocks: number;
  sections: number;
  subsections: number;
  units: number;
  components: number;
  unsupported: number;
}

export const ImportDetailsPage = () => {
  const intl = useIntl();
  const { libraryData } = useLibraryContext();

  return (
    <main className="d-flex">
      <Helmet>
        <title>
          {intl.formatMessage(messages.documentTitle, {
            libraryTitle: libraryData?.title || '',
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <div className="flex-grow-1">
        <Container size="xl" className="mt-4 mb-5">
          <div className="px-4 bg-light-200 border-bottom">
            <SubHeader
              title={intl.formatMessage(messages.importDetailsTitle)}
              hideBorder
            />
          </div>
          <Layout xs={[{ span: 9 }, { span: 3 }]}>
            <Layout.Element>
              <div className="mt-4 px-4">
                <ImportDetailsContent />
              </div>
            </Layout.Element>
            <Layout.Element>
              <HelpSidebar />
            </Layout.Element>
          </Layout>
        </Container>
      </div>
    </main>
  );
};
