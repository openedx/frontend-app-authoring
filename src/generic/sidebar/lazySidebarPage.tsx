import { type ComponentType, lazy, Suspense } from 'react';

/**
 * A sidebar page whose code loads when it first shows, for the apps that register a sidebar's default pages: those load
 * with every site, so they name their pages' components without importing them. The page receives the slot's props.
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
