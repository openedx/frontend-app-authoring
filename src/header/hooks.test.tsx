import { mergeAppConfig, getSiteConfig } from '@openedx/frontend-base';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { useStudioHomeData } from '@src/studio-home/data/apiHooks';
import { getStudioHomeApiUrl } from '@src/studio-home/data/api';
import { initializeMocks } from '@src/testUtils';
import messages from './messages';
import { appId } from '@src/constants';
import {
  useContentMenuItems,
  useToolsMenuItems,
  useSettingMenuItems,
  useLibrarySettingsMenuItems,
  useLibraryToolsMenuItems,
} from './hooks';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  useIntl: () => ({
    formatMessage: jest.fn(message => message.defaultMessage),
  }),
}));

// Bypass React Query for waffle flags, and just return the default values.
mockWaffleFlags({});

jest.mock('@src/studio-home/data/apiHooks', () => ({
  ...jest.requireActual('@src/studio-home/data/apiHooks'),
  useStudioHomeData: jest.fn(),
}));

/** Set the Studio Home data that the header hooks read */
const mockStudioHomeData = (data: Record<string, unknown>) => {
  jest.mocked(useStudioHomeData).mockReturnValue({ data } as unknown as ReturnType<typeof useStudioHomeData>);
};

jest.mock('@src/authz/hooks', () => ({
  ...jest.requireActual('@src/authz/hooks'),
  useCourseUserPermissions: jest.fn(),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  const wrapper = ({ children }: { children: ReactNode; }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return wrapper;
};

describe('header utils', () => {
  describe('getContentMenuItems', () => {
    beforeEach(() => {
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: false,
        canViewCourse: true,
        canManageLibraryUpdates: true,
        canViewPagesAndResources: true,
        canManagePagesAndResources: true,
        canViewCourseUpdates: true,
        canViewFiles: true,
      } as ReturnType<typeof useCourseUserPermissions>);
    });

    it('when video upload page enabled should include Video Uploads option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewCourse: true,
        canViewCourseUpdates: true,
        canViewPagesAndResources: true,
        canViewFiles: true,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: false,
      });
      mergeAppConfig(appId, {
        ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN: 'true',
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      expect(actualItems).toHaveLength(5);
    });
    it('when video upload page disabled should not include Video Uploads option', () => {
      mockWaffleFlags({
        enableAuthzCourseAuthoring: false,
        useNewVideoUploadsPage: false,
      });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewCourse: true,
        canViewCourseUpdates: true,
        canViewPagesAndResources: true,
        canViewFiles: true,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: false,
      });
      mergeAppConfig(appId, {
        ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN: 'false',
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      expect(actualItems).toHaveLength(4);
    });
    it('when authz enabled and user has no permission to view files should not include files option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewFiles: false,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: false,
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const actualItemsTitle = actualItems.map((item) => item.title);
      expect(actualItemsTitle).not.toContain(messages['header.links.filesAndUploads'].defaultMessage);
    });
    it('when authz enabled and user has permission to view files should include files option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewFiles: true,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: false,
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const actualItemsTitle = actualItems.map((item) => item.title);
      expect(actualItemsTitle).toContain(messages['header.links.filesAndUploads'].defaultMessage);
    });
    it('when authz disabled user should view files option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewFiles: true,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: false,
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const actualItemsTitle = actualItems.map((item) => item.title);
      expect(actualItemsTitle).toContain(messages['header.links.filesAndUploads'].defaultMessage);
    });
    it('adds course libraries link to content menu when libraries v2 is enabled', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewCourse: true,
        canManageLibraryUpdates: true,
        canViewCourseUpdates: false,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: true,
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      expect(actualItems[1]).toEqual({ href: '/course/course-123/libraries', title: 'Library Updates' });
    });
    it('when authz enabled and user has no permission to view course updates should not include course updates option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewCourseUpdates: false,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: false,
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const actualItemsTitle = actualItems.map((item) => item.title);
      expect(actualItemsTitle).not.toContain(messages['header.links.updates'].defaultMessage);
    });
    it('when authz enabled and user has permission to view course updates should include course updates option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewCourseUpdates: true,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: false,
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const actualItemsTitle = actualItems.map((item) => item.title);
      expect(actualItemsTitle).toContain(messages['header.links.updates'].defaultMessage);
    });
    it('should always use MFE URL for updates', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: false,
        canViewCourseUpdates: true,
      } as any);
      mockStudioHomeData({
        librariesV2Enabled: false,
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const updatesItem = actualItems.find((item) => item.title === messages['header.links.updates'].defaultMessage);
      expect(updatesItem?.href).toContain('/course/course-123/course_info');
    });
    it('when authz enabled and user has canViewPagesAndResources should include pages and resources option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      mockStudioHomeData({ librariesV2Enabled: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewPagesAndResources: true,
        canManagePagesAndResources: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        expect(result.current.map((item) => item.title)).toContain('Pages & Resources');
      });
    });
    it('when authz enabled and user lacks canViewPagesAndResources should not include pages and resources option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      mockStudioHomeData({ librariesV2Enabled: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewPagesAndResources: false,
        canManagePagesAndResources: false,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        expect(result.current.map((item) => item.title)).not.toContain('Pages & Resources');
      });
    });
    it('when user cannot edit course content should not include optimizer option', () => {
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: false,
        canEditCourseContent: false,
        canViewChecklists: true,
        canImportCourse: true,
        canExportCourse: true,
        canExportTags: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const optimizerItem = renderHook(() => useToolsMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.find(
          item => item.href === '/course/course-123/optimizer',
        );
      expect(optimizerItem).toBeUndefined();
    });

    it('when authz enabled and user has no permissions should return an empty menu', () => {
      mockWaffleFlags({
        enableAuthzCourseAuthoring: true,
        useNewVideoUploadsPage: false,
      });
      mergeAppConfig(appId, {
        ENABLE_VIDEO_UPLOAD_PAGE_LINK_IN_CONTENT_DROPDOWN: 'false',
      });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewCourse: false,
        canManageLibraryUpdates: false,
        canViewCourseUpdates: false,
        canViewPagesAndResources: false,
        canViewFiles: false,
      } as ReturnType<typeof useCourseUserPermissions>);
      mockStudioHomeData({
        librariesV2Enabled: true,
      });
      const actualItems =
        renderHook(() => useContentMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      expect(actualItems).toHaveLength(0);
    });
  });

  describe('getSettingsMenuitems', () => {
    beforeAll(() => {
      mockWaffleFlags({
        enableAuthzCourseAuthoring: false,
        useNewVideoUploadsPage: false,
      });
    });
    beforeEach(() => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      mockStudioHomeData({
        canAccessAdvancedSettings: true,
      });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: false,
        canViewAdvancedSettings: true,
        canViewGradingSettings: true,
        canViewScheduleAndDetails: true,
        canViewCourseTeam: true,
        canViewGroupConfigurations: true,
        canViewCertificates: true,
      } as ReturnType<typeof useCourseUserPermissions>);
    });

    it('when certificate page enabled should include certificates option', () => {
      mergeAppConfig(appId, {
        ENABLE_CERTIFICATE_PAGE: 'true',
      });
      const actualItems =
        renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      expect(actualItems).toHaveLength(6);
    });
    it('when user has access to advanced settings should include advanced settings option', () => {
      const actualItemsTitle = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.map((item) => item.title);
      expect(actualItemsTitle).toContain('Advanced Settings');
    });
    it('when user has no access to advanced settings should not include advanced settings option', () => {
      mockStudioHomeData({ canAccessAdvancedSettings: false });
      const actualItemsTitle = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.map((item) => item.title);
      expect(actualItemsTitle).not.toContain('Advanced Settings');
    });

    it('when the authz.enable_course_authoring flag is enabled and user has access to advanced settings should include advanced settings option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewAdvancedSettings: true,
        canViewGradingSettings: true,
        canViewScheduleAndDetails: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        const actualItemsTitle = result.current.map((item) => item.title);
        expect(actualItemsTitle).toContain('Advanced Settings');
      });
    });

    it('should include course team option when authz is disabled', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        canViewAdvancedSettings: true,
        canViewCourseTeam: true,
      } as any);
      const actualItems =
        renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const courseTeamItem = actualItems.find(item => item.title === 'Course Team');
      expect(courseTeamItem).toEqual({
        href: '/course/course-123/course_team',
        title: 'Course Team',
      });
      const rolesPermissionsItem = actualItems.find(item => item.title === 'Roles and Permissions');
      expect(rolesPermissionsItem).toBeUndefined();
    });

    it('should include the course team option when authz is enabled but there is no admin console', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewCourseTeam: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const actualItems =
        renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      expect(actualItems.find(item => item.title === 'Course Team')).toEqual({
        href: '/course/course-123/course_team',
        title: 'Course Team',
      });
      expect(actualItems.find(item => item.title === 'Roles and Permissions')).toBeUndefined();
    });

    it('should encode courseId in roles and permissions URL', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      // FB-TODO(header): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, {
        ADMIN_CONSOLE_URL: 'http://admin-console.example.com',
      });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewAdvancedSettings: true,
        canViewCourseTeam: true,
      } as any);
      const courseIdWithSpecialChars = 'course-v1:org+course+run';
      const actualItems =
        renderHook(() => useSettingMenuItems(courseIdWithSpecialChars), { wrapper: createWrapper() }).result.current;
      const rolesPermissionsItem = actualItems.find(item => item.title === 'Roles and Permissions');
      expect(rolesPermissionsItem?.href).toBe(
        `http://admin-console.example.com/authz?scope=${encodeURIComponent(courseIdWithSpecialChars)}`,
      );
    });

    it('should open the roles and permissions link in a new tab when authz is enabled', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      // FB-TODO(header): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, {
        ADMIN_CONSOLE_URL: 'http://admin-console.example.com',
      });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewCourseTeam: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const actualItems =
        renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const rolesPermissionsItem = actualItems.find(item => item.title === 'Roles and Permissions');
      expect(rolesPermissionsItem).toEqual({
        href: 'http://admin-console.example.com/authz?scope=course-123',
        title: 'Roles and Permissions',
        target: '_blank',
      });
    });

    it('should not open the course team link in a new tab when authz is disabled', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: false,
        canViewCourseTeam: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const actualItems =
        renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const courseTeamItem = actualItems.find(item => item.title === 'Course Team');
      expect(courseTeamItem).toBeDefined();
      expect(courseTeamItem).not.toHaveProperty('target');
    });

    it('when authz.enable_course_authoring flag is enabled and user has no access to advanced settings should not include advanced settings option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewAdvancedSettings: false,
        canViewGradingSettings: true,
        canViewScheduleAndDetails: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        const actualItemsTitle = result.current.map((item) => item.title);
        expect(actualItemsTitle).not.toContain('Advanced Settings');
      });
    });

    it('when authz.enable_course_authoring flag is enabled and the permission request is still loading, should not include advanced settings option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: true,
        isAuthzEnabled: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        const actualItemsTitle = result.current.map((item) => item.title);
        expect(actualItemsTitle).not.toContain('Advanced Settings');
      });
    });

    it('when authz flag is enabled and user has canViewScheduleAndDetails should include schedule and details option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewScheduleAndDetails: true,
        canViewAdvancedSettings: true,
        canViewGradingSettings: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        const actualItemsTitle = result.current.map((item) => item.title);
        expect(actualItemsTitle).toContain('Schedule & Details');
      });
    });

    it('when authz flag is enabled and user lacks canViewScheduleAndDetails should not include schedule and details option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewScheduleAndDetails: false,
        canViewAdvancedSettings: true,
        canViewGradingSettings: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        const actualItemsTitle = result.current.map((item) => item.title);
        expect(actualItemsTitle).not.toContain('Schedule & Details');
      });
    });

    it('when authz flag is enabled and user has canViewGradingSettings should include grading option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewGradingSettings: true,
        canViewAdvancedSettings: true,
        canViewScheduleAndDetails: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        const actualItemsTitle = result.current.map((item) => item.title);
        expect(actualItemsTitle).toContain('Grading');
      });
    });

    it('when authz flag is enabled and user lacks canViewGradingSettings should not include grading option', async () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewGradingSettings: false,
        canViewAdvancedSettings: true,
        canViewScheduleAndDetails: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      const { result } = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() });
      await waitFor(() => {
        const actualItemsTitle = result.current.map((item) => item.title);
        expect(actualItemsTitle).not.toContain('Grading');
      });
    });

    it('should include roles and permissions option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewAdvancedSettings: true,
        canViewGradingSettings: true,
        canViewScheduleAndDetails: true,
        canViewCourseTeam: true,
      } as ReturnType<typeof useCourseUserPermissions>);
      // FB-TODO(header): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, {
        ADMIN_CONSOLE_URL: 'http://admin-console.example.com',
      });
      const actualItems =
        renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      const rolesPermissionsItem = actualItems.find(item => item.title === 'Roles and Permissions');
      expect(rolesPermissionsItem).toEqual({
        href: 'http://admin-console.example.com/authz?scope=course-123',
        title: 'Roles and Permissions',
        target: '_blank',
      });
    });

    it('when authz flag is enabled and user lacks canViewCourseTeam should not include roles and permissions option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewCourseTeam: false,
      } as any);
      const actualItemsTitle = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.map((item) => item.title);
      expect(actualItemsTitle).not.toContain('Roles and Permissions');
    });

    it('when authz flag is enabled and user lacks canViewGroupConfigurations should not include group configurations option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewGroupConfigurations: false,
      } as any);
      const actualItemsTitle = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.map((item) => item.title);
      expect(actualItemsTitle).not.toContain('Group Configurations');
    });

    it('when authz flag is enabled and user lacks canViewCertificates should not include certificates option', () => {
      mockWaffleFlags({ enableAuthzCourseAuthoring: true });
      mergeAppConfig(appId, {
        ENABLE_CERTIFICATE_PAGE: 'true',
      });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canViewCertificates: false,
      } as any);
      const actualItemsTitle = renderHook(() => useSettingMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.map((item) => item.title);
      expect(actualItemsTitle).not.toContain('Certificates');
    });
  });

  describe('getToolsMenuItems', () => {
    beforeEach(() => {
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: false,
        canEditCourseContent: true,
        canViewChecklists: true,
        canImportCourse: true,
        canExportCourse: true,
        canExportTags: true,
      } as ReturnType<typeof useCourseUserPermissions>);
    });

    it('when tags enabled should include export tags option', () => {
      mergeAppConfig(appId, {
        ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
      });
      const actualItemsHref = renderHook(() => useToolsMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.map((item) => item.href);
      expect(actualItemsHref).toEqual([
        '/course/course-123/import',
        '/course/course-123/export',
        `${getSiteConfig().cmsBaseUrl}/course/course-123#export-tags`,
        '/course/course-123/checklists',
        '/course/course-123/optimizer',
      ]);
    });
    it('when tags disabled should not include export tags option', () => {
      mergeAppConfig(appId, {
        ENABLE_TAGGING_TAXONOMY_PAGES: 'false',
      });
      const actualItemsHref = renderHook(() => useToolsMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.map((item) => item.href);
      expect(actualItemsHref).toEqual([
        '/course/course-123/import',
        '/course/course-123/export',
        '/course/course-123/checklists',
        '/course/course-123/optimizer',
      ]);
    });

    it('when user can edit course content should include optimizer option', () => {
      const optimizerItem = renderHook(() => useToolsMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current.find(
          item => item.href === '/course/course-123/optimizer',
        );
      expect(optimizerItem).toBeDefined();
    });

    it('when authz enabled and user has no permissions should return an empty menu', () => {
      mockWaffleFlags({
        enableAuthzCourseAuthoring: true,
      });
      mergeAppConfig(appId, {
        ENABLE_TAGGING_TAXONOMY_PAGES: 'true',
      });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: true,
        canEditCourseContent: false,
        canViewChecklists: false,
        canImportCourse: false,
        canExportCourse: false,
        canExportTags: false,
      } as ReturnType<typeof useCourseUserPermissions>);
      const actualItems = renderHook(() => useToolsMenuItems('course-123'), { wrapper: createWrapper() }).result
        .current;
      expect(actualItems).toHaveLength(0);
    });
  });

  describe('useLibrarySettingsMenuItems', () => {
    afterEach(() => {
      // FB-TODO(header): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, { ADMIN_CONSOLE_URL: null });
    });

    it('should contain team access url', () => {
      // FB-TODO(header): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, { ADMIN_CONSOLE_URL: null });

      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', false), { wrapper: createWrapper() }).result
          .current;
      expect(items).toContainEqual({ title: 'Library Team', href: 'http://localhost/?sa=manage-team' });
    });
    it('should contain admin console url if set', () => {
      // FB-TODO(header): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, {
        ADMIN_CONSOLE_URL: 'http://admin-console.com',
      });
      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', false), { wrapper: createWrapper() }).result
          .current;
      expect(items).toContainEqual({
        title: 'Library Team',
        href: 'http://admin-console.com/authz?scope=library-123',
      });
    });
    it('should contain admin console url if set and readOnly is true', () => {
      // FB-TODO(header): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
      mergeAppConfig(appId, {
        ADMIN_CONSOLE_URL: 'http://admin-console.com',
      });
      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', true), { wrapper: createWrapper() }).result.current;
      expect(items).toContainEqual({
        title: 'Library Team',
        href: 'http://admin-console.com/authz?scope=library-123',
      });
    });
  });

  describe('with the Studio Home data loaded from the server', () => {
    beforeEach(() => {
      // Use the real query, not the mock
      jest.mocked(useStudioHomeData).mockImplementation(
        jest.requireActual('@src/studio-home/data/apiHooks').useStudioHomeData,
      );
      mockWaffleFlags({ enableAuthzCourseAuthoring: false });
      jest.mocked(useCourseUserPermissions).mockReturnValue({
        isLoading: false,
        isAuthzEnabled: false,
        canViewCourse: true,
        canManageLibraryUpdates: true,
        canViewAdvancedSettings: true,
      } as ReturnType<typeof useCourseUserPermissions>);
    });

    it('adds the course libraries and advanced settings links once the data is loaded', async () => {
      const { axiosMock } = initializeMocks();
      axiosMock.onGet(getStudioHomeApiUrl()).reply(200, {
        libraries_v2_enabled: true,
        can_access_advanced_settings: true,
      });
      const wrapper = createWrapper();
      const content = renderHook(() => useContentMenuItems('course-123'), { wrapper });
      const settings = renderHook(() => useSettingMenuItems('course-123'), { wrapper });

      await waitFor(() => {
        expect(content.result.current.map((item) => item.title)).toContain('Library Updates');
      });
      await waitFor(() => {
        expect(settings.result.current.map((item) => item.title)).toContain('Advanced Settings');
      });
    });

    it('leaves them out while the data cannot be loaded', async () => {
      const { axiosMock } = initializeMocks();
      axiosMock.onGet(getStudioHomeApiUrl()).reply(500);
      const wrapper = createWrapper();
      const content = renderHook(() => useContentMenuItems('course-123'), { wrapper });
      const settings = renderHook(() => useSettingMenuItems('course-123'), { wrapper });

      await waitFor(() => expect(axiosMock.history.get.length).toBeGreaterThan(0));
      expect(content.result.current.map((item) => item.title)).not.toContain('Library Updates');
      expect(settings.result.current.map((item) => item.title)).not.toContain('Advanced Settings');
    });
  });

  describe('useLibraryToolsMenuItems', () => {
    it('should contain backup and import url', () => {
      const items =
        renderHook(() => useLibraryToolsMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      expect(items).toContainEqual({
        href: '/library/course-123/backup',
        title: 'Back up to local archive',
      });
      expect(items).toContainEqual({ href: '/library/course-123/import', title: 'Import' });
    });
  });
});
