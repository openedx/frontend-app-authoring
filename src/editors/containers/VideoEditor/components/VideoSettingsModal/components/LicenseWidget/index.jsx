import React from 'react';
import {
  FormattedMessage,
  useIntl,
} from '@edx/frontend-platform/i18n';
import {
  Button,
  Stack,
} from '@openedx/paragon';
import { Add } from '@openedx/paragon/icons';

import { useEditorContext } from '@src/editors/EditorContext';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import { useCourseLicense } from '@src/editors/containers/VideoEditor/data/hooks';
import CollapsibleFormWidget from '@src/editors/sharedComponents/CollapsibleFormWidget/CollapsibleFormWidget';
import * as hooks from './hooks';
import messages from './messages';
import LicenseBlurb from './LicenseBlurb';
import LicenseSelector from './LicenseSelector';
import LicenseDetails from './LicenseDetails';
import LicenseDisplay from './LicenseDisplay';

/**
 * Collapsible Form widget controlling video license type and details
 */
const LicenseWidget = () => {
  const intl = useIntl();
  const { isLibrary } = useEditorContext();
  const { state: { licenseType, licenseDetails }, updateField } = useVideoEditor();
  const { courseLicenseType, courseLicenseDetails } = useCourseLicense();
  const { license, details, level } = hooks.determineLicense({
    isLibrary,
    licenseType,
    licenseDetails,
    courseLicenseType,
    courseLicenseDetails,
  });
  const { licenseDescription, levelDescription } = hooks.determineText({ level });
  return (
    <CollapsibleFormWidget
      subtitle={
        <div>
          <LicenseBlurb license={license} details={details} />
          <div className="x-small mt-2">{levelDescription}</div>
        </div>
      }
      title={intl.formatMessage(messages.title)}
    >
      <Stack gap={4}>
        {license ?
          (
            <>
              <LicenseSelector license={license} level={level} />
              <LicenseDetails license={license} details={details} level={level} />
              <LicenseDisplay
                license={license}
                details={details}
                licenseDescription={licenseDescription}
              />
            </>
          ) :
          null}
        {!licenseType ?
          (
            <>
              <div className="border-primary-100 border-bottom my-2" />
              <Button
                className="text-primary-500 font-weight-bold justify-content-start pl-0"
                size="sm"
                iconBefore={Add}
                variant="link"
                onClick={() => updateField({ licenseType: 'select', licenseDetails: {} })}
              >
                <FormattedMessage {...messages.addLicenseButtonLabel} />
              </Button>
            </>
          ) :
          null}
      </Stack>
    </CollapsibleFormWidget>
  );
};

export default LicenseWidget;
