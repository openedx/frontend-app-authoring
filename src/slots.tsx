import { SlotOperation } from '@openedx/frontend-base';

// The slot operations Authoring adds to a site by default. The widget apps Authoring inserts by default spread their
// `slots` in here: `...(someWidgetApp.slots ?? [])`.
const slots: SlotOperation[] = [];

export default slots;
