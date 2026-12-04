import { useEffect } from 'react';
import { ProblemTypeKeys, ProblemTypes } from '@src/editors/data/constants/problem';
import { getSelectedTypeData } from '../../data/loadProblem';

/**
 * Applies the picked problem type: `updateField` gets the state from the type's template, `setBlockTitle` its
 * title. `defaultSettings` are the camel-cased course defaults from the problem state.
 */
export const onSelect = ({
  selected,
  updateField,
  setBlockTitle,
  defaultSettings,
  formatMessage,
}) =>
() => {
  const { fields, title } = getSelectedTypeData({ selected, defaultSettings, formatMessage });
  updateField(fields);
  setBlockTitle(title);
};

export const useArrowNav = (selected, setSelected) => {
  const detectKeyDown = (e) => {
    const problemTypeValues = Object.values(ProblemTypeKeys);
    switch (e.key) {
      case 'ArrowUp':
        if (problemTypeValues.includes(selected) && ProblemTypes[selected].prev) {
          setSelected(ProblemTypes[selected].prev);
          document.getElementById(ProblemTypes[selected].prev).focus();
        }
        break;
      case 'ArrowDown':
        if (problemTypeValues.includes(selected) && ProblemTypes[selected].next) {
          setSelected(ProblemTypes[selected].next);
          document.getElementById(ProblemTypes[selected].next).focus();
        }
        break;
      default:
    }
  };
  useEffect(() => {
    document.addEventListener('keydown', detectKeyDown, true);
    return () => {
      document.removeEventListener('keydown', detectKeyDown, true);
    };
  }, [selected, setSelected]);
};
