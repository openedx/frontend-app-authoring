import { Slot } from '@openedx/frontend-base';
import { PageBanner } from '@openedx/paragon';
import type { ReactNode } from 'react';

export const pageBannerSlotId = 'org.openedx.frontend.slot.authoring.scheduleAndDetailsPageBanner.v1';

export interface PageBannerSlotProps {
  courseId: string;
  show: boolean;
  onDismiss: () => void;
  lmsLinkForAboutPage?: string;
  courseDisplayName?: string;
  platformName?: string;
  isEditable?: boolean;
}

/** The banner's message comes from the caller, as `children`, and is rendered inside the default `PageBanner`. */
const PageBannerSlot = ({
  courseId,
  show,
  onDismiss,
  children,
  lmsLinkForAboutPage,
  courseDisplayName,
  platformName,
  isEditable,
}: PageBannerSlotProps & { children: ReactNode; }) => (
  <Slot
    id={pageBannerSlotId}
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

export default PageBannerSlot;
