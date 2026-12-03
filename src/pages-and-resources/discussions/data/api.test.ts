import { initializeMocks } from '@src/testUtils';
import { DivisionSchemes } from '@src/data/constants';
import {
  generateProvidersApiResponse,
  legacyApiResponse,
  piazzaApiResponse,
} from '../factories/mockApiResponses';
import {
  getDiscussionsProviders,
  getDiscussionsProvidersUrl,
  getDiscussionsSettings,
  getDiscussionsSettingsUrl,
  postDiscussionsSettings,
} from './api';

const courseId = 'course-v1:edX+TestX+Test_Course';

const externalLinks = {
  learnMore: '',
  configuration: '',
  general: '',
  accessibility: '',
  contactEmail: '',
};

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

describe('discussions API', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('getDiscussionsProviders', () => {
    it('normalizes the providers and their features', async () => {
      axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(200, generateProvidersApiResponse());

      const providers = await getDiscussionsProviders(courseId);

      expect(providers.activeAppId).toEqual('piazza');
      expect(providers.apps.map(app => app.id)).toEqual(['legacy', 'openedx', 'piazza', 'discourse']);
      expect(providers.apps[0]).toEqual({
        id: 'legacy',
        featureIds: ['discussion-page', 'embedded-course-sections', 'wcag-2.1'],
        externalLinks,
        hasFullSupport: true,
        messages: [],
        adminOnlyConfig: false,
      });
      expect(providers.features).toEqual([
        { id: 'discussion-page', featureSupportType: 'basic' },
        { id: 'embedded-course-sections', featureSupportType: 'full' },
        { id: 'wcag-2.1', featureSupportType: 'partial' },
        { id: 'basic-configuration', featureSupportType: 'common' },
      ]);
    });

    it('drops features that no provider supports', async () => {
      const response = generateProvidersApiResponse();
      response.features.push({ id: 'unsupported', feature_support_type: 'basic' });
      axiosMock.onGet(getDiscussionsProvidersUrl(courseId)).reply(200, response);

      const providers = await getDiscussionsProviders(courseId);

      expect(providers.features.map(feature => feature.id)).not.toContain('unsupported');
    });
  });

  describe('getDiscussionsSettings', () => {
    it('normalizes an LTI configuration', async () => {
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, piazzaApiResponse);

      const settings = await getDiscussionsSettings(courseId);

      expect(settings.appConfig).toEqual({
        id: 'piazza',
        consumerKey: 'client_key_123',
        consumerSecret: 'client_secret_123',
        launchUrl: 'https://localhost/example',
      });
      expect(settings.discussionTopicIds).toEqual([]);
      expect(settings.discussionTopics).toEqual([]);
      expect(settings.piiConfig).toEqual({ piiSharing: false, piiShareUsername: false, piiShareEmail: false });
    });

    it('normalizes a legacy configuration', async () => {
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, legacyApiResponse);

      const settings = await getDiscussionsSettings(courseId);

      expect(settings).toEqual(expect.objectContaining({
        enabled: true,
        postingRestrictions: 'scheduled',
        discussionTopicIds: ['13f106c6-6735-4e84-b097-0456cff55960', 'course'],
        discussionTopics: [
          { name: 'Edx', id: '13f106c6-6735-4e84-b097-0456cff55960' },
          { name: 'General', id: 'course' },
        ],
        divideDiscussionIds: [],
      }));
      expect(settings.appConfig).toEqual({
        id: 'legacy',
        allowAnonymousPosts: false,
        allowAnonymousPostsPeers: false,
        reportedContentEmailNotifications: false,
        restrictedDates: [],
        // Not returned by the API: these are added during normalization.
        divisionScheme: DivisionSchemes.COHORT,
        divideByCohorts: false,
        alwaysDivideInlineDiscussions: false,
        allowDivisionByUnit: false,
        divideCourseTopicsByCohorts: false,
        cohortsEnabled: false,
        groupAtSubsection: undefined,
      });
    });

    it('asks for the settings of a given provider', async () => {
      axiosMock.onGet(getDiscussionsSettingsUrl(courseId)).reply(200, piazzaApiResponse);

      await getDiscussionsSettings(courseId, 'piazza');

      expect(axiosMock.history.get[0].params).toEqual({ provider_id: 'piazza' });
    });
  });

  describe('postDiscussionsSettings', () => {
    it('saves an LTI configuration', async () => {
      // If this fails, the POSTed data no longer exactly matches the expected data.
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId), {
        context_key: courseId,
        lti_configuration: {
          lti_1p1_client_key: 'new_consumer_key',
          lti_1p1_client_secret: 'new_consumer_secret',
          lti_1p1_launch_url: 'http://localhost/new_launch_url',
          version: 'lti_1p1',
        },
        plugin_configuration: {},
        provider_type: 'piazza',
      }).reply(200, {
        ...piazzaApiResponse,
        lti_configuration: {
          lti_1p1_client_key: 'new_consumer_key',
          lti_1p1_client_secret: 'new_consumer_secret',
          lti_1p1_launch_url: 'https://localhost/new_launch_url',
          version: 'lti_1p1',
        },
      });

      const settings = await postDiscussionsSettings(courseId, 'piazza', {
        consumerKey: 'new_consumer_key',
        consumerSecret: 'new_consumer_secret',
        launchUrl: 'http://localhost/new_launch_url',
      });

      expect(settings.appConfig).toEqual({
        id: 'piazza',
        consumerKey: 'new_consumer_key',
        consumerSecret: 'new_consumer_secret',
        launchUrl: 'https://localhost/new_launch_url',
      });
    });

    it('saves a legacy configuration', async () => {
      const pluginConfiguration = {
        allow_anonymous: true,
        allow_anonymous_to_peers: true,
        reported_content_email_notifications: true,
        always_divide_inline_discussions: true,
        discussion_blackouts: [],
        division_scheme: DivisionSchemes.COHORT,
        discussion_topics: {
          Edx: { id: '13f106c6-6735-4e84-b097-0456cff55960' },
          General: { id: 'course' },
        },
        divided_course_wide_discussions: ['13f106c6-6735-4e84-b097-0456cff55960', 'course'],
      };
      // If this fails, the POSTed data no longer exactly matches the expected data.
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId), {
        context_key: courseId,
        lti_configuration: {},
        plugin_configuration: pluginConfiguration,
        provider_type: 'legacy',
      }).reply(200, { ...legacyApiResponse, plugin_configuration: pluginConfiguration });

      const settings = await postDiscussionsSettings(courseId, 'legacy', {
        allowAnonymousPosts: true,
        allowAnonymousPostsPeers: true,
        reportedContentEmailNotifications: true,
        restrictedDates: [],
        divideByCohorts: true,
        divideCourseTopicsByCohorts: true,
        divideDiscussionIds: ['13f106c6-6735-4e84-b097-0456cff55960', 'course'],
        discussionTopics: [
          { name: 'Edx', id: '13f106c6-6735-4e84-b097-0456cff55960' },
          { name: 'General', id: 'course' },
        ],
      });

      expect(settings.divideDiscussionIds).toEqual(['13f106c6-6735-4e84-b097-0456cff55960', 'course']);
      expect(settings.appConfig).toEqual(expect.objectContaining({
        id: 'legacy',
        allowAnonymousPosts: true,
        allowAnonymousPostsPeers: true,
        reportedContentEmailNotifications: true,
        divideByCohorts: true,
        divideCourseTopicsByCohorts: true,
      }));
    });

    it('sends the optional course-level settings and restricted dates', async () => {
      axiosMock.onPost(getDiscussionsSettingsUrl(courseId)).reply(200, legacyApiResponse);

      await postDiscussionsSettings(courseId, 'openedx', {
        enabled: true,
        enableInContext: true,
        enableGradedUnits: false,
        unitLevelVisibility: true,
        postingRestrictions: 'scheduled',
        groupAtSubsection: true,
        piiShareUsername: true,
        piiShareEmail: false,
        restrictedDates: [{
          startDate: '2023-08-09',
          startTime: '10:00',
          endDate: '2023-08-10',
          endTime: '11:00',
        }],
      });

      expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({
        context_key: courseId,
        enabled: true,
        enable_in_context: true,
        enable_graded_units: false,
        unit_level_visibility: true,
        posting_restrictions: 'scheduled',
        provider_type: 'openedx',
        lti_configuration: {
          pii_share_username: true,
          pii_share_email: false,
          version: 'lti_1p1',
        },
        plugin_configuration: {
          group_at_subsection: true,
          discussion_blackouts: [['2023-08-09T10:00', '2023-08-10T11:00']],
        },
      });
    });
  });
});
