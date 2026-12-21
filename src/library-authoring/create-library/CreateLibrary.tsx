import { getSiteConfig, useIntl } from '@openedx/frontend-base';
import {
  ActionRow,
  Alert,
  Button,
  Card,
  Container,
  Dropzone,
  Form,
  Icon,
  Spinner,
  StatefulButton,
} from '@openedx/paragon';
import {
  AccessTime,
  Widgets,
  PersonOutline,
} from '@openedx/paragon/icons';
import classNames from 'classnames';
import { Formik } from 'formik';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';

import { REGEX_RULES } from '@src/constants';
import { useOrganizationListData } from '@src/generic/data/apiHooks';
import FormikControl from '@src/generic/FormikControl';
import FormikErrorFeedback from '@src/generic/FormikErrorFeedback';
import SubHeader from '@src/generic/sub-header/SubHeader';
import { useStudioHome } from '@src/studio-home/hooks';

import type { ContentLibrary } from '../data/api';
import { CreateContentLibraryArgs } from './data/api';
import { useCreateLibraryV2, useCreateLibraryRestore, useGetLibraryRestoreStatus } from './data/apiHooks';
import { DROPZONE_ACCEPT_TYPES, LibraryRestoreStatus, VALID_ARCHIVE_EXTENSIONS } from './data/restoreConstants';
import { getAuthoringPath } from '@src/paths';
import messages from './messages';

interface CreateLibraryFormValues {
  title: string;
  org: string;
  slug: string;
}

/**
 * The server answers 400 with a `slug` error when the org already has a library with that ID.
 * The form only submits slugs that pass the server's own slug format check, so a `slug` error
 * here always means the ID is taken.
 */
const isLibraryIdTaken = (error: unknown) => {
  const { response } = (error ?? {}) as { response?: { status?: number; data?: { slug?: unknown; }; }; };
  return response?.status === 400 && !!response.data?.slug;
};

/**
 * Renders the form and logic to create a new library.
 *
 * Use `showInModal` to render this component in a way that can be
 * used in a modal. Currently this component is used in a modal in the
 * legacy libraries migration flow.
 */
export const CreateLibrary = ({
  showInModal = false,
  handleCancel,
  handlePostCreate,
}: {
  showInModal?: boolean;
  handleCancel?: () => void;
  handlePostCreate?: (library: ContentLibrary) => void;
}) => {
  const intl = useIntl();
  const navigate = useNavigate();

  const { noSpaceRule, specialCharsRule } = REGEX_RULES;
  const validSlugIdRegex = /^[a-zA-Z\d]+(?:[\w-]*[a-zA-Z\d]+)*$/;

  // State for archive creation
  const [isFromArchive, setIsFromArchive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [restoreTaskId, setRestoreTaskId] = useState<string>('');
  // The org + ID pair the server rejected as already taken. It stays invalid until either changes.
  // Read at validation time, so a schema built in an earlier render still sees the latest pair.
  const takenLibraryKeyRef = useRef<{ org: string; slug: string; } | null>(null);

  const {
    mutate,
    data,
    isPending,
    isError,
    error,
  } = useCreateLibraryV2();

  const restoreMutation = useCreateLibraryRestore();
  const {
    data: restoreStatus,
  } = useGetLibraryRestoreStatus(restoreTaskId);

  const {
    data: allOrganizations,
    isLoading: isOrganizationListLoading,
  } = useOrganizationListData();

  const {
    studioHomeData: {
      allowedOrganizationsForLibraries,
      allowToCreateNewOrg,
    },
  } = useStudioHome();

  const organizations = (
    allowToCreateNewOrg
      ? allOrganizations
      : allowedOrganizationsForLibraries
  ) || [];

  const handleOnClickCancel = () => {
    if (handleCancel) {
      handleCancel();
    } else {
      navigate(getAuthoringPath('/libraries'));
    }
  };

  // Handle toggling create from archive mode
  const handleCreateFromArchive = useCallback(() => {
    setIsFromArchive(true);
  }, []);

  // Handle file upload
  const handleFileUpload = useCallback(({
    fileData,
    handleError,
  }: {
    fileData: FormData;
    requestConfig: any;
    handleError: any;
  }) => {
    const file = fileData.get('file') as File;
    if (file) {
      // Validate file type using the same extensions as the dropzone
      const fileName = file.name.toLowerCase();
      const isValidFile = VALID_ARCHIVE_EXTENSIONS.some(ext => fileName.endsWith(ext));

      if (isValidFile) {
        setUploadedFile(file);
        // Immediately start the restore process
        restoreMutation.mutate(file, {
          onSuccess: (response) => {
            setRestoreTaskId(response.taskId);
          },
          onError: (restoreError) => {
            handleError(restoreError);
          },
        });
      } else {
        // Call handleError for invalid file types
        handleError(new Error(intl.formatMessage(messages.invalidFileTypeError)));
      }
    }
  }, [restoreMutation, intl]);

  // In an effect, not while rendering: a navigation started during a render updates the router, which renders this
  // component again, which starts the navigation over. Under the shell's router that never gets to finish.
  useEffect(() => {
    if (!data) {
      return;
    }
    if (handlePostCreate) {
      handlePostCreate(data);
    } else {
      navigate(getAuthoringPath(`/library/${data.id}`));
    }
  }, [data]);

  return (
    <>
      {!showInModal && (
        <Helmet>
          <title>
            {intl.formatMessage(messages.pageTitle, {
              headingTitle: intl.formatMessage(messages.createLibrary),
              siteName: getSiteConfig().siteName,
            })}
          </title>
        </Helmet>
      )}
      {/* The page's `main` as a route's page. In a modal, the page that opens the modal has its own. */}
      <Container as={showInModal ? 'div' : 'main'} size="md" className="p-4 mt-3">
        {!showInModal && (
          <SubHeader
            title={intl.formatMessage(messages.createLibrary)}
            headerActions={!isFromArchive ?
              (
                <Button
                  variant="outline-primary"
                  onClick={handleCreateFromArchive}
                >
                  {intl.formatMessage(messages.createFromArchiveButton)}
                </Button>
              ) :
              null}
          />
        )}

        {/* Archive upload section - shown above form when in archive mode */}
        {isFromArchive && (
          <div className="mb-4">
            {!uploadedFile && !restoreMutation.isPending && (
              <Dropzone
                data-testid="library-archive-dropzone"
                accept={DROPZONE_ACCEPT_TYPES}
                onProcessUpload={handleFileUpload}
                maxSize={5 * 1024 * 1024 * 1024} // 5GB
                style={{ height: '300px' }}
              />
            )}

            {/* Loading state - show spinner in DropZone-like container */}
            {restoreMutation.isPending && (
              <div
                className="border border-2 border-dashed border-light-400 d-flex align-items-center justify-content-center"
                style={{
                  height: '300px',
                  borderRadius: '8px',
                  backgroundColor: '#f8f9fa',
                }}
              >
                <Spinner
                  animation="border"
                  screenReaderText={intl.formatMessage(messages.uploadingStatus)}
                />
              </div>
            )}

            {uploadedFile && restoreStatus?.state === LibraryRestoreStatus.Succeeded && restoreStatus.result && (
              // Show restore result data when succeeded
              <Card className="mb-4">
                <Card.Body>
                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-start p-4 text-primary-700">
                    <div className="flex-grow-1 mb-4 mb-md-0">
                      <span className="mb-4">{restoreStatus.result.title}</span>
                      <p className="small mb-0">
                        {restoreStatus.result.org} / {restoreStatus.result.slug}
                      </p>
                    </div>
                    <div className="d-flex flex-column gap-2 align-items-md-start">
                      <div className="d-flex align-items-md-center gap-2">
                        <Icon src={Widgets} className="mr-2" style={{ width: '20px', height: '20px' }} />
                        <span className="x-small">
                          {intl.formatMessage(messages.archiveComponentsCount, {
                            countSections: restoreStatus.result.sections,
                            countSubsections: restoreStatus.result.subsections,
                            countUnits: restoreStatus.result.units,
                            countComponents: restoreStatus.result.components,
                          })}
                        </span>
                      </div>
                      {(restoreStatus.result.createdBy?.email && restoreStatus.result.createdOnServer) && (
                        <div className="d-flex align-items-md-center gap-2">
                          <Icon src={PersonOutline} className="mr-2" style={{ width: '20px', height: '20px' }} />
                          <span className="x-small">
                            {intl.formatMessage(messages.archiveRestoredCreatedBy, {
                              createdBy: restoreStatus.result.createdBy?.email,
                              server: restoreStatus.result.createdOnServer,
                            })}
                          </span>
                        </div>
                      )}
                      <div className="d-flex align-items-md-center gap-2">
                        <Icon src={AccessTime} className="mr-2" style={{ width: '20px', height: '20px' }} />
                        <span className="x-small">
                          {intl.formatMessage(messages.archiveBackupDate, {
                            date: new Date(restoreStatus.result.createdAt).toLocaleDateString(),
                            time: new Date(restoreStatus.result.createdAt).toLocaleTimeString(),
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            )}
          </div>
        )}

        {(restoreTaskId || restoreMutation.isError) && (
          <div className="mb-4">
            {(restoreStatus?.state === LibraryRestoreStatus.Pending
              || restoreStatus?.state === LibraryRestoreStatus.InProgress) && (
              <Alert variant="info">
                {intl.formatMessage(messages.restoreInProgress)}
              </Alert>
            )}
            {(restoreStatus?.state === LibraryRestoreStatus.Failed || restoreMutation.isError) && (
              <Alert variant="danger">
                {restoreStatus?.state === LibraryRestoreStatus.Failed && (
                  <div>
                    {intl.formatMessage(messages.restoreError)}
                    {restoreStatus.errorLog && (
                      <div>
                        <a href={restoreStatus.errorLog} target="_blank" rel="noopener noreferrer">
                          {intl.formatMessage(messages.viewErrorLogText)}
                        </a>
                      </div>
                    )}
                  </div>
                )}
                {restoreMutation.isError && (
                  <div>
                    {restoreMutation.error?.message
                      || intl.formatMessage(messages.genericErrorMessage)}
                  </div>
                )}
              </Alert>
            )}
          </div>
        )}

        <Formik<CreateLibraryFormValues>
          initialValues={{
            title: '',
            org: '',
            slug: '',
          }}
          validationSchema={Yup.object().shape({
            title: Yup.string()
              .required(intl.formatMessage(messages.requiredFieldError)),
            org: Yup.string()
              .required(intl.formatMessage(messages.requiredFieldError))
              .matches(
                specialCharsRule,
                intl.formatMessage(messages.disallowedCharsError),
              )
              .matches(noSpaceRule, intl.formatMessage(messages.noSpaceError)),
            slug: Yup.string()
              .required(intl.formatMessage(messages.requiredFieldError))
              .matches(
                validSlugIdRegex,
                intl.formatMessage(messages.invalidSlugError),
              )
              .test(
                'library-id-not-taken',
                intl.formatMessage(messages.slugAlreadyExistsError),
                (slug, context) =>
                  !(
                    takenLibraryKeyRef.current
                    && takenLibraryKeyRef.current.slug === slug
                    && takenLibraryKeyRef.current.org === context.parent.org
                  ),
              ),
          })}
          onSubmit={(values, { validateForm }) => {
            const submitData = { ...values } as CreateContentLibraryArgs;

            // If we're creating from archive and have a successful restore, include the learningPackageId
            if (isFromArchive && restoreStatus?.state === LibraryRestoreStatus.Succeeded && restoreStatus.result) {
              submitData.learning_package = restoreStatus.result.learningPackageId;
            }

            mutate(submitData, {
              onError: (createError) => {
                if (isLibraryIdTaken(createError)) {
                  takenLibraryKeyRef.current = { org: values.org, slug: values.slug };
                  // Validates the current values, so a late reply doesn't flag an ID the user already changed.
                  void validateForm();
                }
              },
            });
          }}
        >
          {(formikProps) => (
            <Form onSubmit={formikProps.handleSubmit}>
              <FormikControl
                name="title"
                label={<Form.Label>{intl.formatMessage(messages.titleLabel)}</Form.Label>}
                value={formikProps.values.title}
                placeholder={intl.formatMessage(messages.titlePlaceholder)}
                help={intl.formatMessage(messages.titleHelp)}
                className=""
                controlClasses="pb-2"
              />
              <Form.Group>
                <Form.Label>{intl.formatMessage(messages.orgLabel)}</Form.Label>
                <Form.Autosuggest
                  name="org"
                  isLoading={isOrganizationListLoading}
                  onChange={(event) =>
                    formikProps.setFieldValue(
                      'org',
                      allowToCreateNewOrg
                        ? (event.selectionId || event.userProvidedText)
                        : event.selectionId,
                    )}
                  placeholder={intl.formatMessage(messages.orgPlaceholder)}
                >
                  {organizations.map((org) => <Form.AutosuggestOption key={org} id={org}>{org}
                  </Form.AutosuggestOption>)}
                </Form.Autosuggest>
                <FormikErrorFeedback name="org">
                  <Form.Text>{intl.formatMessage(messages.orgHelp)}</Form.Text>
                </FormikErrorFeedback>
              </Form.Group>
              <FormikControl
                name="slug"
                label={<Form.Label>{intl.formatMessage(messages.slugLabel)}</Form.Label>}
                value={formikProps.values.slug}
                placeholder={intl.formatMessage(messages.slugPlaceholder)}
                help={intl.formatMessage(messages.slugHelp)}
                className=""
                controlClasses="pb-2"
              />
              <ActionRow
                className={classNames(
                  {
                    'justify-content-start': !showInModal,
                    'justify-content-end': showInModal,
                  },
                )}
              >
                <Button
                  variant="outline-primary"
                  onClick={handleOnClickCancel}
                >
                  {intl.formatMessage(messages.cancelCreateLibraryButton)}
                </Button>
                <StatefulButton
                  type="submit"
                  variant="primary"
                  className="action btn-primary"
                  state={isPending ? 'disabled' : 'enabled'}
                  disabledStates={['disabled']}
                  labels={{
                    enabled: intl.formatMessage(messages.createLibraryButton),
                    disabled: intl.formatMessage(messages.createLibraryButtonPending),
                  }}
                />
              </ActionRow>
            </Form>
          )}
        </Formik>
        {isError && !isLibraryIdTaken(error) && (
          <Alert variant="danger" className="mt-3">
            {intl.formatMessage(messages.createLibraryError)}
          </Alert>
        )}
      </Container>
    </>
  );
};
