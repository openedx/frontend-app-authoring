import {
  useCallback,
  useState,
  useEffect,
} from 'react';

import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';

import {
  handleIndexTransformEvent,
  onValue,
  onChecked,
} from './handlers';

/**
 * updateArray(array, index, val)
 * Returns a new array with the element at <index> replaced with <val>
 * @param {any[]} array - array of values
 * @param {number} index - array index to replace
 * @param {any} val - new value
 * @return {any[]} - new array with element at index replaced with val
 */
export const updatedArray = (array, index, val) => {
  const newArray = [...array];
  newArray.splice(index, 1, val);
  return newArray;
};

/**
 * updateObject(object, index, val)
 * Returns a new object with the element at <index> replaced with <val>
 * @param {object} object - object of values
 * @param {string} index - object index to replace
 * @param {any} val - new value
 * @return {any[]} - new object with element at index replaced with val
 */
export const updatedObject = (obj, index, val) => ({ ...obj, [index]: val });

/**
 * useValueHooks({ key })
 * returns the video editor state and local state associated with the given data key, as well as methods
 * to update either or both of those.
 * @param {string} key - video state key
 * @return {object} - hooks based on the local and video editor value associated with the given key
 *   formValue - value in the video editor state
 *   setFormValue - sets the field in the video editor state
 *   local - value state in hook
 *   setLocal - sets form field in hook
 *   setAll - sets form field in hook AND in the video editor state
 */
export const useValueHooks = ({ key }) => {
  const { state, updateField } = useVideoEditor();
  const formValue = state[key];
  const [local, setLocal] = useState(formValue);
  const setFormValue = useCallback((val) => updateField({ [key]: val }), [updateField, key]);

  useEffect(() => {
    setLocal(formValue);
  }, [formValue]);

  const setAll = useCallback(
    (val) => {
      setLocal(val);
      setFormValue(val);
    },
    [setLocal, setFormValue],
  );
  return {
    formValue,
    local,
    setLocal,
    setFormValue,
    setAll,
  };
};

/**
 * genericWidget({ key })
 * Returns the value-tied hooks for inputs associated with a flat value in the video editor state.
 * includes onChange, onBlur, and onCheckedChange methods.  blur and checked change
 * instantly affect both the editor state and local, while change (while typing) only affects
 * the local component.
 * @param {string} key - video state key
 * @return {object} - state hooks
 *   formValue - value in the video editor state
 *   setFormValue - sets the field in the video editor state
 *   local - value state in hook
 *   setLocal - sets form field in hook
 *   setAll - sets form field in hook AND in the video editor state
 *   onChange - handle input change by updating local state
 *   onCheckedChange - handle checked change by updating local and editor state
 *   onBlur - handle input blur by updating local and editor states
 */
export const genericWidget = ({ key }) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const widget = useValueHooks({ key });
  return {
    ...widget,
    onChange: onValue(widget.setLocal),
    onCheckedChange: onChecked(widget.setAll),
    onBlur: onValue(widget.setAll),
  };
};

/**
 * arrayWidget({ key })
 * Returns the value-tied hooks for inputs associated with a value in an array in the video editor state.
 * includes onChange, onBlur, and onClear methods.  blur changes local and editor state,
 * on change affects only local state, and onClear sets both to an empty string.
 * The creators from this widget will require an index to provide the final event-handler.
 * @param {string} key - video state key
 * @return {object} - state hooks, as for genericWidget, plus
 *   onChange(index) - handle input change by updating local state
 *   onBlur(index) - handle input blur by updating local and editor states
 *   onClear(index) - handle clear event by setting value to empty string
 */
export const arrayWidget = ({ key }) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const widget = useValueHooks({ key });
  return {
    ...widget,
    onBlur: handleIndexTransformEvent({
      handler: onValue,
      setter: widget.setAll,
      transform: updatedArray,
      local: widget.local,
    }),
    onChange: handleIndexTransformEvent({
      handler: onValue,
      setter: widget.setLocal,
      transform: updatedArray,
      local: widget.local,
    }),
    onClear: (index) => () => widget.setAll(updatedArray(widget.local, index, '')),
  };
};

/**
 * objectWidget({ key })
 * Returns the value-tied hooks for inputs associated with a value in an object in the video editor state.
 * includes onChange and onBlur methods.  blur changes local and editor state,
 * on change affects only local state.
 * The creators from this widget will require an index to provide the final event-handler.
 * @param {string} key - video state key
 * @return {object} - state hooks, as for genericWidget, plus
 *   onChange(index) - handle input change by updating local state
 *   onBlur(index) - handle input blur by updating local and editor states
 */
export const objectWidget = ({ key }) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const widget = useValueHooks({ key });
  return {
    ...widget,
    onChange: handleIndexTransformEvent({
      handler: onValue,
      setter: widget.setLocal,
      transform: updatedObject,
      local: widget.local,
    }),
    onBlur: handleIndexTransformEvent({
      handler: onValue,
      setter: widget.setAll,
      transform: updatedObject,
      local: widget.local,
    }),
  };
};

/**
 * widgetValues({ fields })
 * widget value populator, that takes a fields mapping (dataKey: widgetFn) and returns object of widget values.
 * The widget functions are hooks, so the fields must not change between renders.
 * @param {object} fields - object with video data keys for keys and widget methods for values
 * @return {object} - { <key>: <widgetFn({ key })> }
 */
export const widgetValues = ({ fields }) =>
  Object.keys(fields).reduce(
    (obj, key) => ({
      ...obj,
      [key]: fields[key]({ key }),
    }),
    {},
  );
