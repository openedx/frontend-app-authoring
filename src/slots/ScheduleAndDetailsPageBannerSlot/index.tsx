import { Slot } from '@openedx/frontend-base';
import { PageBanner } from '@openedx/paragon';
import type { ReactNode } from 'react';

export const scheduleAndDetailsPageBannerSlotId = 'org.openedx.frontend.slot.authoring.scheduleAndDetailsPageBanner.v1';

export interface ScheduleAndDetailsPageBannerSlotProps {
  courseId: string;
  show: boolean;
  onDismiss: () => void;
  lmsLinkForAboutPage?: string;
  courseDisplayName?: string;
  platformName?: string;
  isEditable?: boolean;
}

/** The banner's message comes from the caller, as `children`, and is rendered inside the default `PageBanner`. */
const ScheduleAndDetailsPageBannerSlot = ({
  courseId,
  show,
  onDismiss,
  children,
  lmsLinkForAboutPage,
  courseDisplayName,
  platformName,
  isEditable,
}: ScheduleAndDetailsPageBannerSlotProps & { children: ReactNode; }) => (
  <Slot
    id={scheduleAndDetailsPageBannerSlotId}
    courseId={courseId}
    show={show}
    onDismiss={onDismiss}
    lmsLinkForAboutPage={lmsLinkForAboutPage}
    courseDisplayName={courseDisplayName}
    platformName={platformName}
    isEditable={isEditable}
  >
    <div className="align-items-start">
      <PageBanner
        show={show}
        dismissible
        onDismiss={onDismiss}
        variant="light"
        dismissAltText="Close"
      >
        {children}
      </PageBanner>
    </div>
  </Slot>
);

export default ScheduleAndDetailsPageBannerSlot;
