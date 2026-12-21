import React from 'react';
import { Helmet } from 'react-helmet';
import { getSiteConfig, useIntl } from '@openedx/frontend-base';

import { LibraryAndComponentPicker } from '@src/library-authoring/component-picker';
import messages from '@src/library-authoring/component-picker/messages';
import { ContentType } from '@src/library-authoring/routes';

// Legacy Studio loads these pages in an iframe to add library content to a course. They pick components only.
const extraFilter = ['NOT block_type = "unit"', 'NOT block_type = "section"', 'NOT block_type = "subsection"'];
const visibleTabs = [ContentType.home, ContentType.components, ContentType.collections];

/**
 * The page around the picker, with the document title and the page's one `main`. In picker mode, the library pages
 * the picker shows set neither.
 */
const PickerPage = ({ children }: { children: React.ReactNode; }) => {
  const intl = useIntl();
  return (
    <main>
      <Helmet>
        <title>{intl.formatMessage(messages.pageTitle, { siteName: getSiteConfig().siteName })}</title>
      </Helmet>
      {children}
    </main>
  );
};

/** `component-picker`: pick one component. */
export const ComponentPickerPage = () => (
  <PickerPage>
    <LibraryAndComponentPicker extraFilter={extraFilter} visibleTabs={visibleTabs} />
  </PickerPage>
);

/** `component-picker/multiple`: pick several components. */
export const MultipleComponentPickerPage = () => (
  <PickerPage>
    <LibraryAndComponentPicker componentPickerMode="multiple" extraFilter={extraFilter} visibleTabs={visibleTabs} />
  </PickerPage>
);
