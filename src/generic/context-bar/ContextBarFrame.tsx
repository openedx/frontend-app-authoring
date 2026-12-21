import { forwardRef, type ReactNode } from 'react';
import { Container, Skeleton } from '@openedx/paragon';

/** What a context bar is about. Written to the bar's `data-context`. */
export type ContextBarContext = 'course' | 'library';

export interface ContextBarFrameProps {
  context: ContextBarContext;
  /** The accessible name of the bar's navigation landmark: "Course", "Library". */
  label: string;
  children: ReactNode;
}

/**
 * The context bar's outer markup: a labelled navigation landmark under the shell's header. Its content sits in a
 * container as wide as the header's. The `id` and `data-context` attributes are stable hooks for tests and styles.
 *
 * It uses none of Authoring's data or styles, so the widget apps can render it while their code loads.
 */
export const ContextBarFrame = forwardRef<HTMLElement, ContextBarFrameProps>(({ context, label, children }, ref) => (
  <nav
    ref={ref}
    id="studio-context-bar"
    data-context={context}
    aria-label={label}
    className="authoring-context-bar border-bottom"
  >
    <Container fluid size="xl" className="authoring-context-bar__row d-flex align-items-center py-2">
      {children}
    </Container>
  </nav>
));

/**
 * A placeholder for the identity block while there is nothing to show yet. Its two lines match the identity block's
 * sizes, so the bar has its final height from the start.
 */
export const ContextBarIdentitySkeleton = () => (
  <div className="authoring-context-bar__identity" data-testid="context-bar-loading">
    <div className="small">
      <Skeleton width="8rem" />
    </div>
    <div className="font-weight-bold">
      <Skeleton width="16rem" />
    </div>
  </div>
);

/** The bar while its code or its data loads. */
export const ContextBarLoading = ({ context, label }: Omit<ContextBarFrameProps, 'children'>) => (
  <ContextBarFrame context={context} label={label}>
    <ContextBarIdentitySkeleton />
  </ContextBarFrame>
);
