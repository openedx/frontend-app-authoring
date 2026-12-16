import React, { ReactNode } from 'react';
// FB-TODO(plugin-slots): port to the Slot API (F8)
import { PluginSlot } from '@openedx/frontend-plugin-framework';
import { PageBanner } from '@openedx/paragon';

export interface PageBannerSlotProps {
  show: boolean;
  onDismiss: () => void;
  children: ReactNode;
  lmsLinkForAboutPage?: string;
  courseDisplayName?: string;
  platformName?: string;
  isEditable?: boolean;
}

const PageBannerSlot: React.FC<PageBannerSlotProps> = ({
  show,
  onDismiss,
  children,
  lmsLinkForAboutPage,
  courseDisplayName,
  platformName,
  isEditable,
}) => (
  <PluginSlot
    id="org.openedx.frontend.authoring.page_banner.v1"
    idAliases={['page_banner_slot']}
    pluginProps={{
      show,
      onDismiss,
      lmsLinkForAboutPage,
      courseDisplayName,
      platformName,
      isEditable,
    }}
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
  </PluginSlot>
);

export default PageBannerSlot;
