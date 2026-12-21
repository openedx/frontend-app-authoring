import { type ReactNode, useRef } from 'react';
import { Nav } from '@openedx/paragon';

import { type ContextBarContext, ContextBarFrame, ContextBarIdentitySkeleton } from './ContextBarFrame';
import { useContextBarStickiness } from './stickiness';

export interface ContextBarProps {
  context: ContextBarContext;
  /** The accessible name of the bar's navigation landmark: "Course", "Library". */
  label: string;
  /** The identity block (`ContextBarIdentity`). While it is `null`, a placeholder of its size holds the bar's height. */
  identity: ReactNode;
  /** The menus (`ContextBarMenu`s), usually a slot holding them. */
  menus: ReactNode;
}

/**
 * The second row under the shell's header: what is being edited on the left, a divider, then its menus. Sticks to the
 * top of the window on wide screens where the shell lets it, and publishes its height while it does: see
 * `stickiness.ts`.
 */
const ContextBar = ({
  context,
  label,
  identity,
  menus,
}: ContextBarProps) => {
  const ref = useRef<HTMLElement>(null);
  useContextBarStickiness(ref);

  return (
    <ContextBarFrame ref={ref} context={context} label={label}>
      {identity ?? <ContextBarIdentitySkeleton />}
      <Nav className="flex-shrink-0">
        {menus}
      </Nav>
    </ContextBarFrame>
  );
};

export default ContextBar;
