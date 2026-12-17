import { FormattedMessage } from '@openedx/frontend-base';
import messages from './messages';
import { ItemHierarchy } from '../hierarchy/ItemHierarchy';

export const ComponentUsageTab = () => (
  <>
    <h4>
      <FormattedMessage {...messages.usageTabHierarchyHeading} />
    </h4>
    <ItemHierarchy />
  </>
);
