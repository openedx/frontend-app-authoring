import {
  createContext,
  useContext,
  useMemo,
} from 'react';
import { getAuthenticatedUser } from '@openedx/frontend-base';
import { useNavigate } from 'react-router-dom';
import { useToggleWithValue } from '@src/hooks';
import { type UnitXBlock, type XBlock } from '@src/data/types';
import { CourseDetailsData } from './data/api';
import { useCourseDetails } from './data/apiHooks';
import { RequestStatusType } from './data/constants';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getCourseOutlinePermissions } from '@src/authz/permissionHelpers';

export type ModalState = {
  value?: XBlock | UnitXBlock;
  subsectionId?: string;
  sectionId?: string;
};

export type CourseAuthoringContextData = {
  /** The ID of the current course */
  courseId: string;
  courseDetails?: CourseDetailsData;
  courseDetailStatus: RequestStatusType;
  canChangeProviders: boolean;
  openUnitPage: (locator: string) => Promise<void>;
  getUnitUrl: (locator: string) => string;
  isUnlinkModalOpen: boolean;
  currentUnlinkModalData?: ModalState;
  openUnlinkModal: (value: ModalState) => void;
  closeUnlinkModal: () => void;
  isLoadingPermissions: boolean;
  canEditCourseContent: boolean;
  canPublishCourseContent: boolean;
};

/**
 * Course Authoring Context.
 * Always available when we're in the context of a single course.
 *
 * Get this using `useCourseAuthoringContext()`
 */
const CourseAuthoringContext = createContext<CourseAuthoringContextData | undefined>(undefined);

type CourseAuthoringProviderProps = {
  children?: React.ReactNode;
  courseId: string;
};

export const CourseAuthoringProvider = ({
  children,
  courseId,
}: CourseAuthoringProviderProps) => {
  const navigate = useNavigate();
  const { data: courseDetails, status: courseDetailStatus } = useCourseDetails(courseId);
  const canChangeProviders = getAuthenticatedUser().administrator || new Date(courseDetails?.start ?? 0) > new Date();
  const [
    isUnlinkModalOpen,
    currentUnlinkModalData,
    openUnlinkModal,
    closeUnlinkModal,
  ] = useToggleWithValue<ModalState>();

  const {
    canEditCourseContent,
    canPublishCourseContent,
    isLoading: isLoadingUserPermissions,
  } = useCourseUserPermissions(courseId, getCourseOutlinePermissions(courseId));

  const getUnitUrl = (locator: string) => `/course/${courseId}/container/${locator}`;

  /**
   * Open the unit page for a given locator.
   */
  const openUnitPage = async (locator: string) => {
    // FB-TODO(src): in-app path: make sure this goes through getAuthoringPath()
    navigate(getUnitUrl(locator));
  };

  const context = useMemo<CourseAuthoringContextData>(() => ({
    courseId,
    courseDetails,
    courseDetailStatus,
    canChangeProviders,
    getUnitUrl,
    openUnitPage,
    isUnlinkModalOpen,
    openUnlinkModal,
    closeUnlinkModal,
    currentUnlinkModalData,
    isLoadingPermissions: isLoadingUserPermissions,
    canEditCourseContent,
    canPublishCourseContent,
  }), [
    courseId,
    courseDetails,
    courseDetailStatus,
    canChangeProviders,
    getUnitUrl,
    openUnitPage,
    isUnlinkModalOpen,
    openUnlinkModal,
    closeUnlinkModal,
    currentUnlinkModalData,
    canEditCourseContent,
    canPublishCourseContent,
    isLoadingUserPermissions,
  ]);

  return (
    <CourseAuthoringContext.Provider value={context}>
      {children}
    </CourseAuthoringContext.Provider>
  );
};

export function useCourseAuthoringContext(): CourseAuthoringContextData {
  const ctx = useContext(CourseAuthoringContext);
  if (ctx === undefined) {
    /* istanbul ignore next */
    throw new Error(
      'useCourseAuthoringContext() was used in a component without a <CourseAuthoringProvider> ancestor.',
    );
  }
  return ctx;
}
