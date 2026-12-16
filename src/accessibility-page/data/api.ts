import { getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';

export const getApiBaseUrl = () => getSiteConfig().cmsBaseUrl;
export const getZendeskrUrl = () => `${getApiBaseUrl()}/zendesk_proxy/v0`;

export interface AccessibilityFormData {
  name: string;
  email: string;
  message: string;
}

/**
 * Posts the form data to zendesk endpoint
 */
export async function postAccessibilityForm({
  name,
  email,
  message,
}: AccessibilityFormData) {
  const data = {
    name,
    tags: ['studio_a11y'],
    email: {
      from: email,
      subject: 'Studio Accessibility Request',
      message,
    },
  };

  await getAuthenticatedHttpClient().post(getZendeskrUrl(), data);
}
