// The parts the course bar and the library bar are built from. The bars themselves are widget apps of their own:
// `src/widgets/CourseBar/` and `src/widgets/LibraryBar/`. The styles are in `ContextBar.scss`, under `src/style.scss`.
// The package index exports the parts a bar of another package builds on.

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
