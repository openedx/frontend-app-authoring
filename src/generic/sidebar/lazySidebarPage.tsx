import { type ComponentType, lazy, Suspense } from 'react';

/**
 * Wraps a sidebar page so its code loads the first time it shows. The apps that register a sidebar's default pages load
 * with every site, so they pass a loader here instead of importing the page's component.
 */
// A page receives the slot's props, whatever they are.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const lazySidebarPage = (load: () => Promise<{ default: ComponentType<any>; }>) => {
  const Page = lazy(load);
  const LazySidebarPage = (props: object) => (
    <Suspense fallback={null}>
      <Page {...props} />
    </Suspense>
  );
  return LazySidebarPage;
};
