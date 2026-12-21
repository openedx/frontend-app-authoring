import { LibraryAndComponentPicker } from '../library-authoring/component-picker';
import { ContentType } from '../library-authoring/routes';

// Legacy Studio loads these pages in an iframe to add library content to a course. They pick components only.
const extraFilter = ['NOT block_type = "unit"', 'NOT block_type = "section"', 'NOT block_type = "subsection"'];
const visibleTabs = [ContentType.home, ContentType.components, ContentType.collections];

/** `component-picker`: pick one component. */
export const ComponentPickerPage = () => (
  <LibraryAndComponentPicker extraFilter={extraFilter} visibleTabs={visibleTabs} />
);

/** `component-picker/multiple`: pick several components. */
export const MultipleComponentPickerPage = () => (
  <LibraryAndComponentPicker componentPickerMode="multiple" extraFilter={extraFilter} visibleTabs={visibleTabs} />
);
