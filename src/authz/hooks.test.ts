import { renderHook } from '@testing-library/react';
import { useUserPermissions } from '@src/authz/data/apiHooks';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { useCourseUserPermissions, useLibraryUpdatesAccess } from './hooks';
import { COURSE_PERMISSIONS } from './constants';

jest.mock('@src/authz/data/apiHooks', () => ({
  useUserPermissions: jest.fn(),
}));

const courseId = 'course-v1:org+course+run';
const permissions = {
  canView: { action: COURSE_PERMISSIONS.VIEW_GRADING_SETTINGS, scope: courseId },
  canEdit: { action: COURSE_PERMISSIONS.EDIT_GRADING_SETTINGS, scope: courseId },
};

describe('useCourseUserPermissions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useUserPermissions).mockReturnValue({
      isLoading: false,
      data: undefined,
    } as unknown as ReturnType<typeof useUserPermissions>);
  });

  it('defaults all permissions to true when authz is disabled', () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: false });

    const { result } = renderHook(() => useCourseUserPermissions(courseId, permissions));

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthzEnabled).toBe(false);
    expect(result.current.canView).toBe(true);
    expect(result.current.canEdit).toBe(true);
  });

  it('returns actual permission values when authz is enabled and permissions are loaded', () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useUserPermissions).mockReturnValue({
      isLoading: false,
      data: { canView: true, canEdit: false },
    } as unknown as ReturnType<typeof useUserPermissions>);

    const { result } = renderHook(() => useCourseUserPermissions(courseId, permissions));

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthzEnabled).toBe(true);
    expect(result.current.canView).toBe(true);
    expect(result.current.canEdit).toBe(false);
  });

  it('returns isLoading=true and permissions as false while authz permissions are loading', () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useUserPermissions).mockReturnValue({
      isLoading: true,
      data: undefined,
    } as unknown as ReturnType<typeof useUserPermissions>);

    const { result } = renderHook(() => useCourseUserPermissions(courseId, permissions));

    expect(result.current.isLoading).toBe(true);
    expect(result.current.isAuthzEnabled).toBe(true);
    expect(result.current.canView).toBe(false);
    expect(result.current.canEdit).toBe(false);
  });

  it('falls back to false for permissions absent from server response when authz is enabled', () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
    jest.mocked(useUserPermissions).mockReturnValue({
      isLoading: false,
      data: {},
    } as unknown as ReturnType<typeof useUserPermissions>);

    const { result } = renderHook(() => useCourseUserPermissions(courseId, permissions));

    expect(result.current.canView).toBe(false);
    expect(result.current.canEdit).toBe(false);
  });

  it('does not validate permissions when courseId is empty, even if authz is enabled', () => {
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });

    const { result } = renderHook(() => useCourseUserPermissions('', permissions));

    // The validation query must be disabled when there is no course context.
    expect(useUserPermissions).toHaveBeenCalledWith(permissions, false);
    expect(result.current.canView).toBe(false);
    expect(result.current.canEdit).toBe(false);
  });
});

describe('useLibraryUpdatesAccess', () => {
  const libraryKey = 'lib:org:lib1';
  const upstreamUsageKey = 'lb:org:lib1:html:1';

  const mockPermissions = ({
    course = {},
    library = {},
    isLoadingLibrary = false,
  }: {
    course?: Record<string, boolean>;
    library?: Record<string, boolean>;
    isLoadingLibrary?: boolean;
  }) => {
    jest.mocked(useUserPermissions).mockImplementation((query) => {
      const isLibraryQuery = Object.keys(query).includes(libraryKey);
      return {
        isLoading: isLibraryQuery && isLoadingLibrary,
        data: isLibraryQuery ? library : course,
      } as unknown as ReturnType<typeof useUserPermissions>;
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockWaffleFlags({ enableAuthzCourseAuthoring: true });
  });

  it('grants review and manage access with the course permissions and the source library permission', () => {
    mockPermissions({
      course: { canViewLibraryUpdates: true, canManageLibraryUpdates: true },
      library: { [libraryKey]: true },
    });

    const { result } = renderHook(() => useLibraryUpdatesAccess(courseId, upstreamUsageKey));

    expect(result.current).toEqual({
      libraryKey,
      isLoading: false,
      canViewLibrary: true,
      canReview: true,
      canManage: true,
    });
  });

  it('grants review but not manage access with only the view library updates permission', () => {
    mockPermissions({
      course: { canViewLibraryUpdates: true, canManageLibraryUpdates: false },
      library: { [libraryKey]: true },
    });

    const { result } = renderHook(() => useLibraryUpdatesAccess(courseId, upstreamUsageKey));

    expect(result.current.canReview).toBe(true);
    expect(result.current.canManage).toBe(false);
  });

  it('denies review and manage access without permission to view the source library', () => {
    mockPermissions({
      course: { canViewLibraryUpdates: true, canManageLibraryUpdates: true },
      library: { [libraryKey]: false },
    });

    const { result } = renderHook(() => useLibraryUpdatesAccess(courseId, upstreamUsageKey));

    expect(result.current.canViewLibrary).toBe(false);
    expect(result.current.canReview).toBe(false);
    expect(result.current.canManage).toBe(false);
  });

  it('reports loading while the source library permission is loading', () => {
    mockPermissions({
      course: { canViewLibraryUpdates: true, canManageLibraryUpdates: true },
      isLoadingLibrary: true,
    });

    const { result } = renderHook(() => useLibraryUpdatesAccess(courseId, upstreamUsageKey));

    expect(result.current.isLoading).toBe(true);
    expect(result.current.canReview).toBe(false);
  });

  it('does not validate a source library when there is no upstream key', () => {
    mockPermissions({
      course: { canViewLibraryUpdates: true, canManageLibraryUpdates: true },
    });

    const { result } = renderHook(() => useLibraryUpdatesAccess(courseId));

    expect(useUserPermissions).toHaveBeenCalledWith({}, false);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.canReview).toBe(false);
  });
});
