import React from 'react';
import PropTypes from 'prop-types';
import {
  FormattedMessage,
  useIntl,
} from '@edx/frontend-platform/i18n';
import {
  ActionRow,
  Form,
  Icon,
  IconButtonWithTooltip,
} from '@openedx/paragon';
import { DeleteOutline } from '@openedx/paragon/icons';

import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import { useCourseLicense } from '@src/editors/containers/VideoEditor/data/hooks';
import { LicenseLevel, LicenseNames, LicenseTypes } from '@src/editors/data/constants/licenses';
import * as hooks from './hooks';
import messages from './messages';

const LicenseSelector = ({
  license,
  level,
}) => {
  const intl = useIntl();
  const { updateField } = useVideoEditor();
  const { courseLicenseType } = useCourseLicense();
  const { levelDescription } = hooks.determineText({ level });
  const onLicenseChange = hooks.onSelectLicense({ updateField });
  const ref = React.useRef();
  return (
    <>
      <ActionRow>
        <Form.Control
          as="select"
          className="w-100 m-0 p-0"
          ref={ref}
          defaultValue={license}
          disabled={level === LicenseLevel.course}
          floatingLabel={intl.formatMessage(messages.licenseTypeLabel)}
          onChange={(e) => onLicenseChange(e.target.value)}
        >
          {Object.entries(LicenseNames).map(([key, text]) => {
            if (license === key) { return <option key={key} value={LicenseTypes[key]} selected>{text}</option>; }
            if (key === LicenseTypes.select) { return <option key={key} hidden>{text}</option>; }
            return <option key={key} value={LicenseTypes[key]}>{text}</option>;
          })}
        </Form.Control>
        {level !== LicenseLevel.course ?
          (
            <>
              <ActionRow.Spacer />
              <IconButtonWithTooltip
                iconAs={Icon}
                src={DeleteOutline}
                onClick={() => {
                  ref.current.value = courseLicenseType;
                  updateField({ licenseType: '', licenseDetails: {} });
                }}
                tooltipPlacement="top"
                tooltipContent={<FormattedMessage {...messages.deleteLicenseSelection} />}
              />
            </>
          ) :
          null}
      </ActionRow>
      <div className="x-small mt-3">{levelDescription}</div>
      {license === LicenseTypes.select ? null : <div className="border-primary-100 mt-3 border-bottom" />}
    </>
  );
};

LicenseSelector.propTypes = {
  license: PropTypes.string.isRequired,
  level: PropTypes.string.isRequired,
};

export default LicenseSelector;
