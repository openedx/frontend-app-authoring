import { useIntl } from '@openedx/frontend-base';
import { Card } from '@openedx/paragon';

import messages from '../messages';

const CertificateWithoutModes = () => {
  const intl = useIntl();
  return (
    <Card>
      <Card.Section className="d-flex justify-content-center">
        <span className="small">{intl.formatMessage(messages.withoutModesText)}</span>
      </Card.Section>
    </Card>
  );
};

export default CertificateWithoutModes;
