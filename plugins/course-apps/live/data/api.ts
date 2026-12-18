import { getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { bbbPlanTypes } from '../constants';

export const getLiveProvidersUrl = (courseId: string) =>
  `${getConfig().STUDIO_BASE_URL}/api/course_live/providers/${courseId}/`;

export const getLiveConfigurationUrl = (courseId: string) =>
  `${getConfig().STUDIO_BASE_URL}/api/course_live/course/${courseId}/`;

export interface LiveProvider {
  id: string;
  featureIds: string[];
  name: string;
  piiSharing?: {
    email?: boolean;
    username?: boolean;
  };
  hasFreeTier?: boolean;
}

export interface LiveProviders {
  /** The ID of the provider that is configured for the course. */
  activeAppId: string;
  apps: LiveProvider[];
}

export interface LiveAppConfig {
  /** The provider this configuration is for. */
  id: string;
  consumerKey?: string;
  consumerSecret?: string;
  launchUrl?: string;
  launchEmail?: string;
  tierType?: string;
}

export interface LiveSettings {
  enabled: boolean;
  piiSharingAllowed: boolean;
  appConfig: LiveAppConfig;
}

/** The values of the live settings form. */
export interface LiveConfigurationFormValues {
  enabled?: boolean;
  consumerKey?: string;
  consumerSecret?: string;
  launchUrl?: string;
  launchEmail?: string;
  provider?: string;
  piiSharingEnable?: boolean;
  piiSharingUsername?: boolean;
  piiSharingEmail?: boolean;
  tierType?: string;
}

function normalizeProviders(data: any): LiveProviders {
  const apps = Object.entries<any>(data.providers.available).map(([key, app]) => ({
    id: key,
    featureIds: app.features,
    name: app.name,
    piiSharing: app.pii_sharing,
    hasFreeTier: app.has_free_tier,
  }));

  return {
    activeAppId: data.providers.active,
    apps,
  };
}

function normalizeLtiConfig(data: Record<string, any>) {
  if (!data || Object.keys(data).length < 1) {
    return {};
  }

  return {
    consumerKey: data.lti_1p1_client_key,
    consumerSecret: data.lti_1p1_client_secret,
    launchUrl: data.lti_1p1_launch_url,
    launchEmail: data.lti_config?.additional_parameters?.custom_instructor_email,
    tierType: data.tierType,
  };
}

export function normalizeSettings(data: any): LiveSettings {
  let tier: string | undefined;
  if (data.provider_type === 'big_blue_button') {
    tier = data.free_tier === true ? bbbPlanTypes.free : bbbPlanTypes.commercial;
  }
  return {
    enabled: data.enabled,
    piiSharingAllowed: data.pii_sharing_allowed,
    appConfig: {
      id: data.provider_type,
      ...normalizeLtiConfig({ ...data.lti_configuration, tierType: tier }),
    },
  };
}

export function deNormalizeSettings(data: LiveConfigurationFormValues) {
  const ltiConfiguration: Record<string, any> = {};
  if (data.consumerKey) {
    ltiConfiguration.lti_1p1_client_key = data.consumerKey;
  }
  if (data.consumerSecret) {
    ltiConfiguration.lti_1p1_client_secret = data.consumerSecret;
  }
  if (data.launchUrl) {
    ltiConfiguration.lti_1p1_launch_url = data.launchUrl;
  }
  if (data?.provider === 'zoom' || data.tierType !== 'Free') {
    ltiConfiguration.lti_config = {};
    if (data.launchEmail) {
      ltiConfiguration.lti_config.additional_parameters = {
        custom_instructor_email: data.launchEmail,
      };
    }
  }
  if (Object.keys(ltiConfiguration).length > 0) {
    // Only add this in if we're sending LTI fields.
    // TODO: Eventually support LTI v1.3 here.
    ltiConfiguration.version = 'lti_1p1';
  }

  const apiData = {
    enabled: data?.enabled || false,
    lti_configuration: Object.keys(ltiConfiguration).length ? ltiConfiguration : undefined,
    provider_type: data?.provider || 'zoom',
    pii_sharing_allowed: data?.piiSharingEnable || false,
    free_tier: data?.provider === 'zoom' ? false : Boolean(data.tierType === 'Free'),
  };
  return apiData;
}

/**
 * Fetches the live providers available to the course, and which one is active.
 */
export async function getLiveProviders(courseId: string): Promise<LiveProviders> {
  const { data } = await getAuthenticatedHttpClient()
    .get(getLiveProvidersUrl(courseId));

  return normalizeProviders(data);
}

/**
 * Fetches the live provider settings for the course.
 */
export async function getLiveConfiguration(courseId: string): Promise<LiveSettings> {
  const { data } = await getAuthenticatedHttpClient()
    .get(getLiveConfigurationUrl(courseId));
  return normalizeSettings(data);
}

/**
 * Saves the live provider settings for the course.
 */
export async function postLiveConfiguration(
  courseId: string,
  config: LiveConfigurationFormValues,
): Promise<LiveSettings> {
  const { data } = await getAuthenticatedHttpClient().post(
    getLiveConfigurationUrl(courseId),
    deNormalizeSettings(config),
  );
  return normalizeSettings(data);
}
