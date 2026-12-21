import type { ReactNode } from 'react';
import { Container } from '@openedx/paragon';

import { useComponentPickerContext } from '@src/library-authoring/common/context/ComponentPickerContext';

interface LibraryPageRowProps {
  children: ReactNode;
  /** The row's element: `main` on a page whose row is its landmark. */
  as?: 'div' | 'main';
}

/**
 * The row that holds a library page and its sidebar. Under the site's header it is capped at the header's width and
 * centered, with no padding of its own, so the sidebar's right edge is the header's. The component picker has no
 * header to line up with, so there it stays a plain row as wide as its frame.
 */
export const LibraryPageRow = ({ children, as: Row = 'div' }: LibraryPageRowProps) => {
  const { componentPickerMode } = useComponentPickerContext();

  if (componentPickerMode) {
    return <Row className="d-flex">{children}</Row>;
  }
  return <Container as={Row} size="xl" className="d-flex px-0">{children}</Container>;
};
