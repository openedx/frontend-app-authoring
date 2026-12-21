import { getLinkProps, getSiteConfig, type MessageDescriptor, useIntl } from '@openedx/frontend-base';
import { Button, Hyperlink } from '@openedx/paragon';

import AuthoringWidgetProviders from '@src/AuthoringWidgetProviders';
import { getAuthoringConfig } from '@src/config';
import { getAuthoringPath } from '@src/paths';

import messages from './messages';

/** The "build a course" quickstart of the Open edX docs for educators. */
export const educatorsDocsUrl = 'https://docs.openedx.org/en/latest/educators/quickstarts/build_a_course.html';
/** The Open edX demo course, on the Open edX training site. */
export const demoCourseUrl =
  'https://apps.training.openedx.io/catalog/courses/course-v1:OpenedX+DemoX+Demo_Course/about';

interface FooterLinkProps {
  id: string;
  label: MessageDescriptor;
  url: string;
}

/** A link in the help panel, shown as a small button. */
const HelpPanelLink = ({ id, label, url }: FooterLinkProps) => {
  const intl = useIntl();
  return (
    <AuthoringWidgetProviders>
      <Button as="a" id={id} size="sm" href={url}>
        {intl.formatMessage(label)}
      </Button>
    </AuthoringWidgetProviders>
  );
};

/**
 * A link in one of the footer's link columns. It renders like the shell's `LinkMenuItem`: a router link for a path in
 * the site, or a plain anchor otherwise. It does not use `LinkMenuItem` itself, because that takes no `id`.
 */
const ColumnLink = ({ id, label, url }: FooterLinkProps) => {
  const intl = useIntl();
  return (
    <AuthoringWidgetProviders>
      <Hyperlink id={id} {...getLinkProps(url)}>
        {intl.formatMessage(label)}
      </Hyperlink>
    </AuthoringWidgetProviders>
  );
};

export const EducatorsDocsLink = () => (
  <HelpPanelLink id="studio-footer-help-docs" label={messages.educatorsDocs} url={educatorsDocsUrl} />
);

export const DemoCourseLink = () => (
  <HelpPanelLink id="studio-footer-help-demo-course" label={messages.demoCourse} url={demoCourseUrl} />
);

export const ContactUsLink = () => (
  <HelpPanelLink
    id="studio-footer-help-contact"
    label={messages.contactUs}
    url={`mailto:${getAuthoringConfig().SUPPORT_EMAIL}`}
  />
);

export const AccessibilityLink = () => (
  <ColumnLink
    id="studio-footer-accessibility"
    label={messages.accessibilityRequest}
    url={getAuthoringPath('/accessibility')}
  />
);

export const LmsLink = () => (
  <ColumnLink
    id="studio-footer-lms"
    label={messages.lms}
    url={getSiteConfig().lmsBaseUrl}
  />
);
