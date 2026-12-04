import { camelCaseObject, ensureConfig, getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { v4 as uuid } from 'uuid';
import { DivisionSchemes } from '@src/data/constants';

import {
  checkStatus,
  endOfDayTime,
  getTime,
  mergeDateTime,
  normalizeDate,
  normalizeTime,
  sortRestrictedDatesByStatus,
  startOfDayTime,
} from '../app-config-form/utils';
import { restrictedDatesStatus as constants } from './constants';

ensureConfig([
  'STUDIO_BASE_URL',
], 'Course Apps API service');

export interface DiscussionsFeature {
  id: string;
  featureSupportType: string;
}

export interface DiscussionsApp {
  id: string;
  messages: unknown[];
  featureIds: string[];
  externalLinks: {
    learnMore: string;
    configuration: string;
    general: string;
    accessibility: string;
    contactEmail: string;
  };
  hasFullSupport: boolean;
  adminOnlyConfig: boolean;
}

/** The discussion providers available to a course, and which one is in use. */
export interface DiscussionsProviders {
  features: DiscussionsFeature[];
  /** The provider currently configured for the course, according to the server. */
  activeAppId: string;
  apps: DiscussionsApp[];
}

export interface DiscussionTopic {
  name: string;
  id: string;
}

export interface RestrictedDate {
  id: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  status: string;
}

export interface DiscussionsAppConfig {
  id: string;
  // Open edX provider fields
  allowAnonymousPosts?: boolean;
  allowAnonymousPostsPeers?: boolean;
  reportedContentEmailNotifications?: boolean;
  divisionScheme?: string;
  alwaysDivideInlineDiscussions?: boolean;
  restrictedDates?: RestrictedDate[];
  allowDivisionByUnit?: boolean;
  divideByCohorts?: boolean;
  divideCourseTopicsByCohorts?: boolean;
  cohortsEnabled?: boolean;
  groupAtSubsection?: boolean;
  // LTI provider fields
  consumerKey?: string;
  consumerSecret?: string;
  launchUrl?: string;
}

export interface PiiConfig {
  piiSharing?: boolean;
  piiShareUsername?: boolean;
  piiShareEmail?: boolean;
}

/** The discussion settings of a course, for one provider. */
export interface DiscussionsSettings {
  enabled: boolean;
  enableInContext: boolean;
  enableGradedUnits: boolean;
  unitLevelVisibility: boolean;
  postingRestrictions: string | null;
  appConfig: DiscussionsAppConfig;
  piiConfig: PiiConfig;
  discussionTopicIds: string[];
  discussionTopics: DiscussionTopic[];
  divideDiscussionIds: string[];
}

/** The form values that `postDiscussionsSettings` knows how to send. All are optional. */
export interface DiscussionsSettingsInput {
  enabled?: boolean;
  enableInContext?: boolean;
  enableGradedUnits?: boolean;
  unitLevelVisibility?: boolean;
  postingRestrictions?: string | null;
  allowAnonymousPosts?: boolean;
  allowAnonymousPostsPeers?: boolean;
  reportedContentEmailNotifications?: boolean;
  divideByCohorts?: boolean;
  groupAtSubsection?: boolean;
  restrictedDates?: Omit<RestrictedDate, 'id' | 'status'>[];
  discussionTopics?: DiscussionTopic[];
  divideCourseTopicsByCohorts?: boolean;
  divideDiscussionIds?: string[];
  consumerKey?: string;
  consumerSecret?: string;
  launchUrl?: string;
  piiShareUsername?: boolean;
  piiShareEmail?: boolean;
  [key: string]: unknown;
}

function normalizeLtiConfig(data) {
  if (!data || Object.keys(data).length < 1) {
    return {};
  }

  return {
    consumerKey: data.lti_1p1_client_key,
    consumerSecret: data.lti_1p1_client_secret,
    launchUrl: data.lti_1p1_launch_url,
  };
}

export function normalizeRestrictedDates(data): RestrictedDate[] {
  if (!data || Object.keys(data).length < 1) {
    return [];
  }

  const normalizeData = data.map(([startDate, endDate]) => ({
    id: uuid(),
    startDate: normalizeDate(startDate),
    startTime: getTime(startDate),
    endDate: normalizeDate(endDate),
    endTime: getTime(endDate),
    status: checkStatus([startDate, endDate]),
  }));

  return [
    ...sortRestrictedDatesByStatus(normalizeData, constants.ACTIVE, 'desc'),
    ...sortRestrictedDatesByStatus(normalizeData, constants.UPCOMING, 'asc'),
    ...sortRestrictedDatesByStatus(normalizeData, constants.COMPLETE, 'desc'),
  ];
}

function normalizePluginConfig(data) {
  if (!data || Object.keys(data).length < 1) {
    return {};
  }

  const enableDivideByCohorts = data.always_divide_inline_discussions && data.division_scheme === 'cohort';
  const enableDivideCourseTopicsByCohorts = enableDivideByCohorts && data.divided_course_wide_discussions.length > 0;
  return {
    allowAnonymousPosts: data.allow_anonymous,
    allowAnonymousPostsPeers: data.allow_anonymous_to_peers,
    reportedContentEmailNotifications: data.reported_content_email_notifications,
    divisionScheme: data.division_scheme,
    alwaysDivideInlineDiscussions: data.always_divide_inline_discussions,
    restrictedDates: normalizeRestrictedDates(data.discussion_blackouts),
    allowDivisionByUnit: false,
    divideByCohorts: enableDivideByCohorts,
    divideCourseTopicsByCohorts: enableDivideCourseTopicsByCohorts,
    cohortsEnabled: data.available_division_schemes?.includes('cohort') || false,
    groupAtSubsection: data.group_at_subsection,
  };
}

function normalizePiiSharing(data): PiiConfig {
  return {
    piiSharing: data.pii_sharing_allowed,
    piiShareUsername: data.pii_sharing_allowed,
    piiShareEmail: data.pii_sharing_allowed,
  };
}

function normalizeAppConfig(data): DiscussionsAppConfig {
  return {
    id: data.provider_type,
    ...normalizePluginConfig(data.plugin_configuration),
    ...normalizeLtiConfig(data.lti_configuration),
  };
}

function normalizeDiscussionTopic(data): DiscussionTopic[] {
  return Object.entries(data).map(([key, value]: [string, any]) => ({
    name: key,
    id: value.id,
  }));
}

function extractDiscussionTopicIds(data): string[] {
  return Object.values(data).map((value: any) => value.id);
}

function normalizeFeatures(data, apps: DiscussionsApp[]): DiscussionsFeature[] {
  if (!data || data.length < 1) {
    return [];
  }

  return camelCaseObject(
    data.filter((feature) => apps.map((app) => app.featureIds.includes(feature.id)).some((supported) => supported)),
  );
}

function normalizeProviders(data): DiscussionsProviders {
  const apps: DiscussionsApp[] = Object.entries(data.available).map(([key, app]: [string, any]) => ({
    id: key,
    messages: app.messages,
    featureIds: app.features,
    externalLinks: {
      learnMore: app.external_links.learn_more,
      configuration: app.external_links.configuration,
      general: app.external_links.general,
      accessibility: app.external_links.accessibility,
      contactEmail: app.external_links.contact_email,
    },
    hasFullSupport: app.has_full_support,
    adminOnlyConfig: !!app.admin_only_config,
  }));
  return {
    features: normalizeFeatures(data.features, apps),
    activeAppId: data.active,
    apps,
  };
}

function normalizeSettings(data): DiscussionsSettings {
  return {
    enabled: data.enabled,
    enableInContext: data.enable_in_context,
    enableGradedUnits: data.enable_graded_units,
    unitLevelVisibility: data.unit_level_visibility,
    postingRestrictions: data.posting_restrictions,
    appConfig: normalizeAppConfig(data),
    piiConfig: normalizePiiSharing(data.lti_configuration),
    discussionTopicIds: data.plugin_configuration.discussion_topics
      ? extractDiscussionTopicIds(data.plugin_configuration.discussion_topics)
      : [],
    discussionTopics: data.plugin_configuration.discussion_topics
      ? normalizeDiscussionTopic(data.plugin_configuration.discussion_topics)
      : [],
    divideDiscussionIds: data.plugin_configuration.divided_course_wide_discussions,
  };
}

export function denormalizeRestrictedDate(restrictedPeriod: Omit<RestrictedDate, 'id' | 'status'>): string[] {
  return [
    mergeDateTime(
      normalizeDate(restrictedPeriod.startDate),
      normalizeTime(startOfDayTime(restrictedPeriod.startTime)),
    ),
    mergeDateTime(
      normalizeDate(restrictedPeriod.endDate),
      normalizeTime(endOfDayTime(restrictedPeriod.endTime)),
    ),
  ];
}

function denormalizeData(courseId: string, appId: string, data: DiscussionsSettingsInput) {
  const pluginConfiguration: Record<string, unknown> = {};

  if ('allowAnonymousPosts' in data) {
    pluginConfiguration.allow_anonymous = data.allowAnonymousPosts;
  }
  if ('allowAnonymousPostsPeers' in data) {
    pluginConfiguration.allow_anonymous_to_peers = data.allowAnonymousPostsPeers;
  }
  if ('reportedContentEmailNotifications' in data) {
    pluginConfiguration.reported_content_email_notifications = data.reportedContentEmailNotifications;
  }
  if ('divideByCohorts' in data) {
    pluginConfiguration.division_scheme = data.divideByCohorts ? DivisionSchemes.COHORT : DivisionSchemes.NONE;
    pluginConfiguration.always_divide_inline_discussions = data.divideByCohorts;
  }
  if ('groupAtSubsection' in data) {
    pluginConfiguration.group_at_subsection = data.groupAtSubsection;
  }
  if (data.restrictedDates?.length) {
    pluginConfiguration.discussion_blackouts = data.restrictedDates.map((restrictedDates) => (
      denormalizeRestrictedDate(restrictedDates)
    ));
  } else if (data.restrictedDates?.length === 0) {
    pluginConfiguration.discussion_blackouts = [];
  }
  if (data.discussionTopics?.length) {
    pluginConfiguration.discussion_topics = data.discussionTopics.reduce((topics, currentTopic) => {
      const newTopics = { ...topics };
      newTopics[currentTopic.name] = { id: currentTopic.id };
      return newTopics;
    }, {});
  }
  if ('divideCourseTopicsByCohorts' in data) {
    pluginConfiguration.divided_course_wide_discussions = data.divideCourseTopicsByCohorts
      ? data.divideDiscussionIds :
      [];
  }

  const ltiConfiguration: Record<string, unknown> = {};

  if (data.consumerKey) {
    ltiConfiguration.lti_1p1_client_key = data.consumerKey;
  }
  if (data.consumerSecret) {
    ltiConfiguration.lti_1p1_client_secret = data.consumerSecret;
  }
  if (data.launchUrl) {
    ltiConfiguration.lti_1p1_launch_url = data.launchUrl;
  }
  if ('piiShareUsername' in data) {
    ltiConfiguration.pii_share_username = data.piiShareUsername;
  }
  if ('piiShareEmail' in data) {
    ltiConfiguration.pii_share_email = data.piiShareEmail;
  }

  if (Object.keys(ltiConfiguration).length > 0) {
    // Only add this in if we're sending LTI fields.
    // TODO: Eventually support LTI v1.3 here.
    ltiConfiguration.version = 'lti_1p1';
  }

  const apiData: Record<string, unknown> = {
    context_key: courseId,
    enabled: data.enabled,
    lti_configuration: ltiConfiguration,
    plugin_configuration: pluginConfiguration,
    provider_type: appId,
  };
  if ('enableInContext' in data) {
    apiData.enable_in_context = data.enableInContext;
  }
  if ('enableGradedUnits' in data) {
    apiData.enable_graded_units = data.enableGradedUnits;
  }
  if ('unitLevelVisibility' in data) {
    apiData.unit_level_visibility = data.unitLevelVisibility;
  }
  if ('postingRestrictions' in data) {
    apiData.posting_restrictions = data.postingRestrictions;
  }
  return apiData;
}

export function getDiscussionsProvidersUrl(courseId: string): string {
  return `${getConfig().STUDIO_BASE_URL}/api/discussions/v0/course/${courseId}/providers`;
}

export function getDiscussionsSettingsUrl(courseId: string): string {
  return `${getConfig().STUDIO_BASE_URL}/api/discussions/v0/course/${courseId}/settings`;
}

export async function getDiscussionsProviders(courseId: string): Promise<DiscussionsProviders> {
  const { data } = await getAuthenticatedHttpClient()
    .get(getDiscussionsProvidersUrl(courseId));

  return normalizeProviders(data);
}

/**
 * Get the discussion settings of a course. Without a `providerId`, the server
 * returns the settings of the provider currently in use.
 */
export async function getDiscussionsSettings(
  courseId: string,
  providerId?: string | null,
): Promise<DiscussionsSettings> {
  const params = providerId ? { params: { provider_id: providerId } } : {};
  const { data } = await getAuthenticatedHttpClient()
    .get(getDiscussionsSettingsUrl(courseId), params);
  return normalizeSettings(data);
}

export async function postDiscussionsSettings(
  courseId: string,
  appId: string,
  values: DiscussionsSettingsInput,
): Promise<DiscussionsSettings> {
  const { data } = await getAuthenticatedHttpClient().post(
    getDiscussionsSettingsUrl(courseId),
    denormalizeData(courseId, appId, values),
  );

  return normalizeSettings(data);
}
