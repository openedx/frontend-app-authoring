// The parts the course bar and the library bar are built from. The bars themselves are separate widget apps, in
// `src/widgets/CourseBar/` and `src/widgets/LibraryBar/`. The styles are in `ContextBar.scss`, loaded by
// `src/style.scss`. The package index exports these parts so another package can build its own bar.

export { default as ContextBar, type ContextBarProps } from './ContextBar';
export {
  type ContextBarContext,
  ContextBarFrame,
  type ContextBarFrameProps,
  ContextBarIdentitySkeleton,
  ContextBarLoading,
} from './ContextBarFrame';
export { default as ContextBarIdentity, type ContextBarIdentityProps } from './ContextBarIdentity';
export { default as ContextBarMenu, type ContextBarMenuItem, type ContextBarMenuProps } from './ContextBarMenu';
export { contextBarHeightProperty, getContextBarStickyHeight, useContextBarStickiness } from './stickiness';
