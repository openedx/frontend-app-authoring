import { type ComponentProps, lazy, Suspense } from 'react';

import Loading from '@src/generic/Loading';
import type * as Picker from './ComponentPicker';

// The picker brings the library page along. The course pages that show it (the outline, the unit page) load it when
// it first shows, not with their own code.
const load = () => import(/* webpackChunkName: "authoring-component-picker" */ './ComponentPicker');

const LoadedComponentPicker = lazy(() => load().then((module) => ({ default: module.ComponentPicker })));
const LoadedLibraryAndComponentPicker = lazy(
  () => load().then((module) => ({ default: module.LibraryAndComponentPicker })),
);

/** `ComponentPicker`, loaded when it first shows. */
export const ComponentPicker = (props: ComponentProps<typeof Picker.ComponentPicker>) => (
  <Suspense fallback={<Loading />}>
    <LoadedComponentPicker {...props} />
  </Suspense>
);

/** `LibraryAndComponentPicker`, loaded when it first shows. */
export const LibraryAndComponentPicker = (props: ComponentProps<typeof Picker.LibraryAndComponentPicker>) => (
  <Suspense fallback={<Loading />}>
    <LoadedLibraryAndComponentPicker {...props} />
  </Suspense>
);
