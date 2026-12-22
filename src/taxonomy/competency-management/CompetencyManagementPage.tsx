import { getSiteConfig, useIntl } from '@openedx/frontend-base';
import {
  Breadcrumb,
  Container,
} from '@openedx/paragon';
import { Helmet } from 'react-helmet';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';

import ConnectionErrorAlert from '@src/generic/ConnectionErrorAlert';
import Loading from '@src/generic/Loading';
import SubHeader from '@src/generic/sub-header/SubHeader';
import CompetencyIcon from '@src/generic/CompetencyIcon';
import taxonomyMessages from '@src/taxonomy/messages';
import { useTaxonomyDetails, useTaxonomyList } from '@src/taxonomy/data/apiHooks';
import { TaxonomyType } from '@src/taxonomy/data/constants';
import type { TaxonomyData } from '@src/taxonomy/data/types';
import { canApplyCompetencies, isCompetencyTaxonomy } from '@src/taxonomy/data/utils';
import { ImportTagsWizardButton } from '@src/taxonomy/import-tags';
import { CompetencyAssociationsPanel } from './associations';
import { getAuthoringPath } from '@src/paths';
import messages from './messages';

const CompetencyManagementPage = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { taxonomyId: taxonomyIdString } = useParams();
  const taxonomyId = Number(taxonomyIdString);

  const { data: taxonomyListData } = useTaxonomyList();
  const canAddTaxonomy = taxonomyListData?.canAddTaxonomy ?? false;

  const {
    data: taxonomy,
    isError,
    isFetched,
  } = useTaxonomyDetails(taxonomyId);

  const handleImportSuccess = (newTaxonomy: TaxonomyData) => {
    navigate(
      isCompetencyTaxonomy(newTaxonomy) ?
        getAuthoringPath(`/taxonomy/${newTaxonomy.id}/competencies`) :
        getAuthoringPath(`/taxonomy/${newTaxonomy.id}`),
    );
  };

  if (!isFetched) {
    return <Loading />;
  }

  if (isError || !taxonomy) {
    return <ConnectionErrorAlert />;
  }

  if (!canApplyCompetencies(taxonomy)) {
    return <Navigate to={getAuthoringPath(`/taxonomy/${taxonomyId}`)} replace />;
  }

  return (
    <>
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, { taxonomyName: taxonomy.name, siteName: getSiteConfig().siteName })}
        </title>
      </Helmet>
      <div className="pt-4.5 pr-4.5 pl-4.5 pb-2 bg-light-100 box-shadow-down-2">
        <Container size="xl">
          <Breadcrumb
            links={[
              { label: intl.formatMessage(taxonomyMessages.headerTitle), to: getAuthoringPath('/taxonomies/') },
            ]}
            activeLabel={taxonomy.name}
            linkAs={Link}
          />
          <SubHeader
            title={taxonomy.name}
            headerActions={canAddTaxonomy ?
              (
                <ImportTagsWizardButton
                  className="text-nowrap"
                  iconBefore={CompetencyIcon}
                  defaultTaxonomyType={TaxonomyType.Competency}
                  onImportSuccess={handleImportSuccess}
                >
                  {intl.formatMessage(messages.importCompetencyFrameworkButton)}
                </ImportTagsWizardButton>
              ) :
              null}
            hideBorder
          />
        </Container>
      </div>
      <div className="bg-light-400 m-4">
        <Container size="xl">
          <CompetencyAssociationsPanel taxonomyId={taxonomyId} taxonomyName={taxonomy.name} />
        </Container>
      </div>
    </>
  );
};

export default CompetencyManagementPage;
