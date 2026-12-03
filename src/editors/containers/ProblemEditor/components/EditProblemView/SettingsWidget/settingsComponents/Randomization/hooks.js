import { useState, useEffect } from 'react';
import { RandomizationTypes, RandomizationTypesKeys } from '@src/editors/data/constants/problem';

export const useRandomizationSettingStatus = ({ randomization, updateSettings }) => {
  const [summary, setSummary] = useState({
    message: RandomizationTypes[RandomizationTypesKeys.NEVER],
    values: {},
  });
  useEffect(() => {
    setSummary({
      message: randomization ? RandomizationTypes[randomization] : RandomizationTypes[RandomizationTypesKeys.NEVER],
    });
  }, [randomization]);

  const handleChange = (event) => {
    updateSettings({ randomization: event.target.value });
  };
  return { summary, handleChange };
};

export default useRandomizationSettingStatus;
