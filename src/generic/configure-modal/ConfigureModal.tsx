import * as Yup from 'yup';
import { useIntl } from '@edx/frontend-platform/i18n';
import {
  ModalDialog,
  Button,
  ActionRow,
  Form,
  Tab,
  Tabs,
} from '@openedx/paragon';
import { Formik } from 'formik';

import { VisibilityTypes } from '@src/data/constants';
import { COURSE_BLOCK_NAMES } from '@src/constants';
import { AccessManagedXBlockDataTypes } from '@src/data/types';
import messages from './messages';
import BasicTab from './BasicTab';
import VisibilityTab from './VisibilityTab';
import AdvancedTab from './AdvancedTab';
import { UnitTab } from './UnitTab';
import { PUBLISH_TYPES } from '@src/course-unit/constants';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfigureSubmit: (args: object) => void;
  enableProctoredExams?: boolean;
  enableTimedExams?: boolean;
  currentItemData?: AccessManagedXBlockDataTypes;
  isXBlockComponent?: boolean;
  isSelfPaced?: boolean;
  isOverflowVisible?: boolean;
}

const ConfigureModal = ({
  isOpen,
  onClose,
  onConfigureSubmit,
  currentItemData,
  enableProctoredExams = false,
  enableTimedExams = false,
  isXBlockComponent = false,
  isSelfPaced,
  isOverflowVisible = false,
}: Props) => {
  const intl = useIntl();
  const { canEditCourseContent } = useCourseAuthoringContext();

  if (!currentItemData) {
    return null;
  }

  const {
    displayName,
    start: sectionStartDate,
    visibilityState,
    due,
    isTimeLimited,
    defaultTimeLimitMinutes,
    hideAfterDue,
    showCorrectness,
    courseGraders,
    category: _category,
    format,
    userPartitionInfo,
    ancestorHasStaffLock,
    hasExplicitStaffLock,
    isPrereq,
    prereqs,
    prereq,
    prereqMinScore,
    prereqMinCompletion,
    releasedToStudents,
    wasExamEverLinkedWithExternal,
    isProctoredExam,
    isOnboardingExam,
    isPracticeExam,
    examReviewRules,
    supportsOnboarding,
    showReviewRules,
    onlineProctoringRules,
    discussionEnabled,
  } = currentItemData;
  const category = _category ?? '';
  // A staff-locked subsection with a prerequisite reports visibilityState "gated", not "staff_only".
  const isVisibleToStaffOnly = visibilityState === VisibilityTypes.STAFF_ONLY || !!hasExplicitStaffLock;
  // A unit or component inside a hidden section/subsection is staff-only too, but its own setting can't
  // override that. Its "Hide from learners" value reflects only its own lock, so unticking isn't a silent
  // no-op and saving other settings doesn't add a lock that would keep it hidden after the parent is shown.
  const isHiddenByParent = !!ancestorHasStaffLock;
  const isStaffLockOnlyInherited = isHiddenByParent && !hasExplicitStaffLock;
  const isSectionOrSubsection = [
    COURSE_BLOCK_NAMES.chapter.id,
    COURSE_BLOCK_NAMES.sequential.id,
  ].includes(category);

  const getSelectedGroups = () => {
    if ((userPartitionInfo?.selectedPartitionIndex || 0) >= 0) {
      return userPartitionInfo?.selectablePartitions[userPartitionInfo?.selectedPartitionIndex]
        ?.groups
        .filter(({ selected }) => selected)
        .map(({ id }) => `${id}`)
        || [];
    }
    return [];
  };

  const defaultPrereqScore = (val) => {
    if (val === null || val === undefined) {
      return 100;
    }
    return parseFloat(val);
  };

  const initialValues = {
    releaseDate: sectionStartDate,
    isVisibleToStaffOnly: isSectionOrSubsection
      ? isVisibleToStaffOnly
      : isVisibleToStaffOnly && !isStaffLockOnlyInherited,
    graderType: format == null ? 'notgraded' : format,
    dueDate: due == null ? '' : due,
    isTimeLimited,
    isProctoredExam,
    isOnboardingExam,
    isPracticeExam,
    examReviewRules,
    defaultTimeLimitMinutes,
    hideAfterDue: hideAfterDue === undefined ? false : hideAfterDue,
    showCorrectness,
    isPrereq,
    prereqUsageKey: prereq,
    prereqMinScore: defaultPrereqScore(prereqMinScore),
    prereqMinCompletion: defaultPrereqScore(prereqMinCompletion),
    // by default it is -1 i.e. accessible to all learners & staff
    selectedPartitionIndex: userPartitionInfo?.selectedPartitionIndex,
    selectedGroups: getSelectedGroups(),
    discussionEnabled,
  };

  const validationSchema = Yup.object().shape({
    isTimeLimited: Yup.boolean(),
    isProctoredExam: Yup.boolean(),
    isPracticeExam: Yup.boolean(),
    isOnboardingExam: Yup.boolean(),
    examReviewRules: Yup.string(),
    defaultTimeLimitMinutes: Yup.number().nullable(true),
    hideAfterDueState: Yup.boolean(),
    showCorrectness: Yup.string().required(),
    isPrereq: Yup.boolean(),
    prereqUsageKey: Yup.string().nullable(true),
    prereqMinScore: Yup.number().min(
      0,
      intl.formatMessage(messages.minScoreError),
    ).max(
      100,
      intl.formatMessage(messages.minScoreError),
    ).nullable(true),
    prereqMinCompletion: Yup.number().min(
      0,
      intl.formatMessage(messages.minScoreError),
    ).max(
      100,
      intl.formatMessage(messages.minScoreError),
    ).nullable(true),
    selectedPartitionIndex: Yup.number().integer(),
    selectedGroups: Yup.array().of(Yup.string()),
    discussionEnabled: Yup.boolean(),
  });

  // A component's only setting here is group access. With no groups to restrict by,
  // there is nothing to change, so saving would be a no-op.
  const hasNothingToSave = isXBlockComponent && !userPartitionInfo?.selectablePartitions?.length;

  const dialogTitle = isXBlockComponent
    ? intl.formatMessage(messages.componentTitle, { title: displayName })
    : intl.formatMessage(messages.title, { title: displayName });

  const configureHandlers: Record<string, {
    handleSave: (data: Record<string, any>) => void;
    renderBody: (values: any, setFieldValue: any) => React.ReactNode;
  }> = {
    [COURSE_BLOCK_NAMES.chapter.id]: {
      handleSave: (data) => {
        onConfigureSubmit({
          isVisibleToStaffOnly: data.isVisibleToStaffOnly,
          startDatetime: data.releaseDate || null,
        });
      },
      renderBody: (values, setFieldValue) => {
        const visibilityTab = (
          <Tab eventKey="visibility" title={intl.formatMessage(messages.visibilityTabTitle)}>
            <VisibilityTab
              values={values}
              setFieldValue={setFieldValue}
              category={category}
              isSubsection={false}
              showWarning={isVisibleToStaffOnly}
            />
          </Tab>
        );
        // A section's Basic tab only holds the release date, which self-paced courses don't use.
        if (isSelfPaced) {
          return <Tabs>{visibilityTab}</Tabs>;
        }
        return (
          <Tabs>
            <Tab eventKey="basic" title={intl.formatMessage(messages.basicTabTitle)}>
              <BasicTab
                values={values}
                setFieldValue={setFieldValue}
                isSubsection={false}
                courseGraders={courseGraders || []}
                isSelfPaced={false}
              />
            </Tab>
            {visibilityTab}
          </Tabs>
        );
      },
    },
    [COURSE_BLOCK_NAMES.sequential.id]: {
      handleSave: (data) => {
        onConfigureSubmit({
          isVisibleToStaffOnly: data.isVisibleToStaffOnly,
          releaseDate: data.releaseDate || null,
          graderType: data.graderType,
          dueDate: data.dueDate,
          isTimeLimited: data.isTimeLimited,
          isProctoredExam: data.isProctoredExam,
          isOnboardingExam: data.isOnboardingExam,
          isPracticeExam: data.isPracticeExam,
          examReviewRules: data.examReviewRules,
          defaultTimeLimitMinutes: data.isTimeLimited ? data.defaultTimeLimitMinutes : 0,
          hideAfterDue: data.hideAfterDue,
          showCorrectness: data.showCorrectness,
          isPrereq: data.isPrereq,
          prereqUsageKey: data.prereqUsageKey,
          prereqMinScore: data.prereqMinScore,
          prereqMinCompletion: data.prereqMinCompletion,
        });
      },
      renderBody: (values, setFieldValue) => (
        <Tabs>
          <Tab eventKey="basic" title={intl.formatMessage(messages.basicTabTitle)}>
            <BasicTab
              values={values}
              setFieldValue={setFieldValue}
              isSubsection
              courseGraders={courseGraders || []}
              isSelfPaced={!!isSelfPaced}
            />
          </Tab>
          <Tab eventKey="visibility" title={intl.formatMessage(messages.visibilityTabTitle)}>
            <VisibilityTab
              values={values}
              setFieldValue={setFieldValue}
              category={category}
              isSubsection
              showWarning={isVisibleToStaffOnly}
              isSelfPaced={isSelfPaced}
            />
          </Tab>
          <Tab eventKey="advanced" title={intl.formatMessage(messages.advancedTabTitle)}>
            <div className="mt-4">
              <AdvancedTab
                values={values}
                setFieldValue={setFieldValue}
                prereqs={prereqs}
                releasedToStudents={releasedToStudents}
                wasExamEverLinkedWithExternal={wasExamEverLinkedWithExternal}
                enableProctoredExams={enableProctoredExams}
                enableTimedExams={enableTimedExams}
                supportsOnboarding={supportsOnboarding}
                showReviewRules={showReviewRules}
                wasProctoredExam={isProctoredExam}
                onlineProctoringRules={onlineProctoringRules}
              />
            </div>
          </Tab>
        </Tabs>
      ),
    },
  };

  // Node-content handler shared by vertical, libraryContent, splitTest, component
  const nodeHandler = {
    handleSave: (data: Record<string, any>) => {
      const groupAccess: Record<string, any> = {};
      if (data.selectedPartitionIndex >= 0) {
        const partitionId = userPartitionInfo!.selectablePartitions[data.selectedPartitionIndex].id;
        groupAccess[partitionId] = data.selectedGroups.map((g: string) => parseInt(g, 10));
      }
      onConfigureSubmit({
        isVisibleToStaffOnly: data.isVisibleToStaffOnly,
        type: PUBLISH_TYPES.republish,
        groupAccess,
        discussionEnabled: data.discussionEnabled,
      });
    },
    renderBody: (values, setFieldValue) => (
      <UnitTab
        isXBlockComponent={isXBlockComponent}
        category={category}
        values={values}
        setFieldValue={setFieldValue}
        showWarning={visibilityState === VisibilityTypes.STAFF_ONLY && !ancestorHasStaffLock}
        isHiddenByParent={isHiddenByParent}
        userPartitionInfo={userPartitionInfo}
      />
    ),
  };

  [
    COURSE_BLOCK_NAMES.vertical.id,
    COURSE_BLOCK_NAMES.libraryContent.id,
    COURSE_BLOCK_NAMES.splitTest.id,
    COURSE_BLOCK_NAMES.component.id,
  ].forEach(
    (key) => {
      configureHandlers[key] = nodeHandler;
    },
  );

  const activeHandler = configureHandlers[category];

  const handleSave = (data: Record<string, any>) => {
    activeHandler?.handleSave(data);
  };

  const renderModalBody = (values: any, setFieldValue: any) => {
    return activeHandler?.renderBody(values, setFieldValue) ?? null;
  };

  return (
    <ModalDialog
      className="configure-modal"
      title={dialogTitle}
      size="lg"
      isOpen={isOpen}
      onClose={onClose}
      hasCloseButton
      isFullscreenOnMobile
      isOverflowVisible={isOverflowVisible}
    >
      <div data-testid="configure-modal">
        <ModalDialog.Header className="configure-modal__header">
          <ModalDialog.Title>
            {dialogTitle}
          </ModalDialog.Title>
        </ModalDialog.Header>
        <Formik
          initialValues={initialValues}
          onSubmit={handleSave}
          validationSchema={validationSchema}
          validateOnBlur
          validateOnChange
        >
          {({
            values,
            handleSubmit,
            setFieldValue,
          }) => (
            <Form onSubmit={handleSubmit}>
              <ModalDialog.Body className="configure-modal__body">
                <Form.Group size="sm" className="form-field">
                  {renderModalBody(values, setFieldValue)}
                </Form.Group>
              </ModalDialog.Body>
              {canEditCourseContent && (
                <ModalDialog.Footer className="pt-1">
                  <ActionRow>
                    <ModalDialog.CloseButton variant="tertiary">
                      {intl.formatMessage(messages.cancelButton)}
                    </ModalDialog.CloseButton>
                    <Button
                      data-testid="configure-save-button"
                      disabled={hasNothingToSave}
                      type="submit"
                    >
                      {intl.formatMessage(messages.saveButton)}
                    </Button>
                  </ActionRow>
                </ModalDialog.Footer>
              )}
            </Form>
          )}
        </Formik>
      </div>
    </ModalDialog>
  );
};

export default ConfigureModal;
