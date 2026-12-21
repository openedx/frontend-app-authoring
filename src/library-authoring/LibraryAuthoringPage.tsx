import {
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Helmet } from 'react-helmet';
import classNames from 'classnames';
import { useIntl, getSiteConfig } from '@openedx/frontend-base';
import {
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Container,
  Stack,
  Tab,
  Tabs,
} from '@openedx/paragon';
import { Add, InfoOutline } from '@openedx/paragon/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import { useModulestoreMigrationStatus } from '@src/data/apiHooks';
import Loading from '@src/generic/Loading';
import SubHeader from '@src/generic/sub-header/SubHeader';
import NotFoundAlert from '@src/generic/NotFoundAlert';
import { useStudioHome } from '@src/studio-home/hooks';
import {
  SearchContextProvider,
  TypesFilterData,
} from '@src/search-manager';
import { ToastContext } from '@src/generic/toast-context';
import migrationMessages from '@src/legacy-libraries-migration/messages';

import { FiltersProps } from '@src/library-authoring/library-filters';
import { MainFilters } from '@src/library-authoring/library-filters/MainFilters';
import { useMultiLibraryContext } from '@src/library-authoring/common/context/MultiLibraryContext';
import { usePublishedFilterContext } from '@src/library-authoring/common/context/PublishedFilterContext';
import LibraryContent from './LibraryContent';
import { LibraryPageRow } from '@src/library-authoring/generic/library-page-row';
import { LibrarySidebar } from './library-sidebar';
import { useComponentPickerContext } from './common/context/ComponentPickerContext';
import { useOptionalLibraryContext } from './common/context/LibraryContext';
import { SidebarBodyItemId, useSidebarContext } from './common/context/SidebarContext';
import { allLibraryPageTabs, ContentType, useLibraryRoutes } from './routes';
import messages from './messages';
import { libraryQueryPredicate } from './data/apiHooks';

const HeaderActions = () => {
  const intl = useIntl();

  const { readOnly } = useOptionalLibraryContext();

  const {
    openAddContentSidebar,
    openLibrarySidebar,
    closeLibrarySidebar,
    sidebarItemInfo,
  } = useSidebarContext();

  const { componentPickerMode } = useComponentPickerContext();

  const infoSidebarIsOpen = sidebarItemInfo?.type === SidebarBodyItemId.Info;

  const { navigateTo } = useLibraryRoutes();
  const handleOnClickInfoSidebar = useCallback(() => {
    if (infoSidebarIsOpen) {
      closeLibrarySidebar();
    } else {
      openLibrarySidebar();
    }

    if (!componentPickerMode) {
      // If not in component picker mode, reset selected item when opening the info sidebar
      navigateTo({ selectedItemId: '' });
    }
  }, [navigateTo, sidebarItemInfo, closeLibrarySidebar, openLibrarySidebar]);

  return (
    <div className="header-actions">
      <Button
        className={classNames('mr-1', {
          'normal-border': !infoSidebarIsOpen,
          'open-border': infoSidebarIsOpen,
        })}
        iconBefore={InfoOutline}
        variant="outline-primary rounded-0"
        onClick={handleOnClickInfoSidebar}
      >
        {intl.formatMessage(messages.libraryInfoButton)}
      </Button>
      {!componentPickerMode && (
        <Button
          className="ml-1"
          iconBefore={Add}
          variant="primary rounded-0"
          onClick={openAddContentSidebar}
          disabled={readOnly}
        >
          {intl.formatMessage(messages.newContentButton)}
        </Button>
      )}
    </div>
  );
};

export const SubHeaderTitle = ({ title }: { title: ReactNode; }) => {
  const intl = useIntl();

  const { readOnly } = useOptionalLibraryContext();
  const { componentPickerMode } = useComponentPickerContext();

  const showReadOnlyBadge = readOnly && !componentPickerMode;

  return (
    <Stack direction="vertical" className="mt-1.5">
      {title}
      {showReadOnlyBadge && (
        <div>
          <Badge variant="primary" style={{ fontSize: '50%' }}>
            {intl.formatMessage(messages.readOnlyBadge)}
          </Badge>
        </div>
      )}
    </Stack>
  );
};

/**
 * The `main` landmark of a library page that also serves as the component picker's content. As a route's page it
 * renders `main`. Inside the picker it renders only its children, since the page that shows the picker has its own.
 */
export const LibraryPageMain = ({ children }: { children: ReactNode; }) => {
  const { componentPickerMode } = useComponentPickerContext();
  return componentPickerMode ? children : <main>{children}</main>;
};

interface LibraryAuthoringPageProps {
  returnToLibrarySelection?: () => void;
  visibleTabs?: ContentType[];
  FiltersComponent?: React.ComponentType<FiltersProps>;
}

const LibraryAuthoringPage = ({
  returnToLibrarySelection,
  visibleTabs = allLibraryPageTabs,
  FiltersComponent = MainFilters,
}: LibraryAuthoringPageProps) => {
  const intl = useIntl();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const { showToast } = useContext(ToastContext);
  const queryClient = useQueryClient();

  // Get migration status every second if applicable
  const migrationId = params.get('migration_task');
  const {
    data: migrationStatusData,
  } = useModulestoreMigrationStatus(migrationId);

  const {
    isLoadingPage: isLoadingStudioHome,
    isFailedLoadingPage: isFailedLoadingStudioHome,
    librariesV2Enabled,
  } = useStudioHome();

  const {
    componentPickerMode,
    restrictToLibrary,
    extraFilter: pickerExtraFilter,
  } = useComponentPickerContext();
  const { showOnlyPublished } = usePublishedFilterContext();
  const {
    libraryId,
    libraryData,
    isLoadingLibraryData,
    extraFilter: contextExtraFilter,
  } = useOptionalLibraryContext();
  const { selectedLibraries, selectedCollections } = useMultiLibraryContext();
  const { sidebarItemInfo } = useSidebarContext();

  const {
    insideCollections,
    insideComponents,
    insideUnits,
    insideSection,
    insideSections,
    insideSubsection,
    insideSubsections,
    navigateTo,
  } = useLibraryRoutes();

  // The activeKey determines the currently selected tab.
  const getActiveKey = () => {
    if (componentPickerMode) {
      return visibleTabs[0];
    }
    if (insideCollections) {
      return ContentType.collections;
    }
    if (insideComponents) {
      return ContentType.components;
    }
    if (insideUnits) {
      return ContentType.units;
    }
    if (insideSubsections) {
      return ContentType.subsections;
    }
    if (insideSections) {
      return ContentType.sections;
    }
    return ContentType.home;
  };

  const [activeKey, setActiveKey] = useState<ContentType>(getActiveKey);

  useEffect(() => {
    if (!componentPickerMode) {
      // Update the active key whenever the route changes. This ensures that the correct tab is selected
      // when navigating using the browser's back/forward buttons because it does not trigger a re-render.
      setActiveKey(getActiveKey());
    }
  }, [location.key, getActiveKey]);

  const handleTabChange = useCallback((key: ContentType) => {
    setActiveKey(key);
    if (!componentPickerMode) {
      navigateTo({ contentType: key });
    }
  }, [navigateTo]);

  // Verify the migration task status
  if (migrationId && libraryId) {
    let deleteMigrationIdParam = false;
    if (migrationStatusData?.state === 'Succeeded') {
      // Check if any library migrations failed.
      // A `Succeeded` state means that the bulk migration ended, but some libraries might have failed.
      const failedMigrations = migrationStatusData.parameters.filter(item => item.isFailed);
      if (failedMigrations.length > 1) {
        showToast(intl.formatMessage(migrationMessages.migrationFailedMultiple));
      } else if (failedMigrations.length === 1) {
        showToast(intl.formatMessage(
          migrationMessages.migrationFailedOneLibrary,
          {
            key: failedMigrations[0].source,
          },
        ));
      } else {
        showToast(intl.formatMessage(migrationMessages.migrationSuccess));
      }
      queryClient.invalidateQueries({ predicate: (query) => libraryQueryPredicate(query, libraryId) });
      deleteMigrationIdParam = true;
    } else if (migrationStatusData?.state === 'Failed') {
      // A `Failed` state means that the entire bulk migration has failed.
      showToast(intl.formatMessage(migrationMessages.migrationFailed));
      deleteMigrationIdParam = true;
    } else if (migrationStatusData?.state === 'Canceled') {
      /* istanbul ignore next */
      deleteMigrationIdParam = true;
    }

    if (deleteMigrationIdParam) {
      params.delete('migration_task');
      navigate({
        pathname: location.pathname,
        search: params.toString(),
      }, { replace: true });
    }
  }

  if (isLoadingLibraryData) {
    return (
      <LibraryPageMain>
        <Loading />
      </LibraryPageMain>
    );
  }

  if (!isLoadingStudioHome && (!librariesV2Enabled || isFailedLoadingStudioHome)) {
    return (
      <LibraryPageMain>
        <Alert variant="danger">
          {intl.formatMessage(messages.librariesV2DisabledError)}
        </Alert>
      </LibraryPageMain>
    );
  }

  if (libraryId && !libraryData) {
    return (
      <LibraryPageMain>
        <NotFoundAlert />
      </LibraryPageMain>
    );
  }

  const breadcumbs = componentPickerMode && !restrictToLibrary ?
    (
      <Breadcrumb
        links={[
          {
            label: intl.formatMessage(messages.returnToLibrarySelection),
            onClick: returnToLibrarySelection,
          },
        ]}
        linkAs={Link}
      />
    ) :
    undefined;

  const extraFilter: string[] = [];
  if (libraryId) {
    extraFilter.push(`context_key = "${libraryId}"`);
  }
  if (selectedLibraries && selectedLibraries.length > 0) {
    extraFilter.push(`context_key IN ["${selectedLibraries.join('","')}"]`);
  }
  if (selectedCollections && selectedCollections.length > 0) {
    extraFilter.push(`collections.key IN ["${selectedCollections.join('","')}"]`);
  }
  if (showOnlyPublished) {
    extraFilter.push('last_published IS NOT NULL');
  }

  if (contextExtraFilter) {
    extraFilter.push(...contextExtraFilter);
  }
  if (pickerExtraFilter) {
    extraFilter.push(...pickerExtraFilter);
  }

  const activeTypeFilters = {
    components: 'type = "library_block"',
    collections: 'type = "collection"',
    units: 'block_type = "unit"',
    subsections: 'block_type = "subsection"',
    sections: 'block_type = "section"',
  };
  if (activeKey !== ContentType.home) {
    extraFilter.push(activeTypeFilters[activeKey]);
  }

  // Disable filtering by block/problem type when viewing the Collections/Units/Sections/Subsections tab,
  // or when inside a specific Section or Subsection.
  const onlyOneType = insideCollections || insideUnits || insideSections || insideSubsections
    || insideSection || insideSubsection
    || !([ContentType.home, ContentType.components].includes(activeKey));
  const overrideTypesFilter = onlyOneType
    ? new TypesFilterData()
    : undefined;

  const tabTitles = {
    [ContentType.home]: intl.formatMessage(messages.homeTab),
    [ContentType.collections]: intl.formatMessage(messages.collectionsTab),
    [ContentType.components]: intl.formatMessage(messages.componentsTab),
    [ContentType.units]: intl.formatMessage(messages.unitsTab),
    [ContentType.subsections]: intl.formatMessage(messages.subsectionsTab),
    [ContentType.sections]: intl.formatMessage(messages.sectionsTab),
  };

  const visibleTabsToRender = visibleTabs.map((contentType) => (
    <Tab key={contentType} eventKey={contentType} title={tabTitles[contentType]} />
  ));

  return (
    <LibraryPageMain>
      <LibraryPageRow>
        <div className="flex-grow-1">
          {libraryData && !componentPickerMode && (
            <Helmet>
              <title>
                {intl.formatMessage(messages.pageTitle, {
                  libraryTitle: libraryData.title,
                  siteName: getSiteConfig().siteName,
                })}
              </title>
            </Helmet>
          )}
          <Container
            className={classNames('library-authoring-page', {
              'px-4 mt-4 mb-5': !componentPickerMode,
              'library-authoring-page-embedded': componentPickerMode,
            })}
          >
            <SearchContextProvider
              indexType="library"
              extraFilter={extraFilter}
              overrideTypesFilter={overrideTypesFilter}
              skipUrlUpdate={!!componentPickerMode}
            >
              {libraryData
                && (
                  <SubHeader
                    title={<SubHeaderTitle title={libraryData.title} />}
                    subtitle={!componentPickerMode ? intl.formatMessage(messages.headingSubtitle) : undefined}
                    breadcrumbs={breadcumbs}
                    headerActions={<HeaderActions />}
                    hideBorder
                  />
                )}
              {visibleTabs.length > 1 && (
                <Tabs
                  variant="tabs"
                  activeKey={activeKey}
                  onSelect={handleTabChange}
                  className="my-3"
                >
                  {visibleTabsToRender}
                </Tabs>
              )}
              <FiltersComponent onlyOneType={onlyOneType} />
              <LibraryContent contentType={activeKey} />
            </SearchContextProvider>
          </Container>
        </div>
        {!!sidebarItemInfo?.type && (
          <div className="library-authoring-sidebar box-shadow-left-1 bg-white" data-testid="library-sidebar">
            <LibrarySidebar />
          </div>
        )}
      </LibraryPageRow>
    </LibraryPageMain>
  );
};

export default LibraryAuthoringPage;
