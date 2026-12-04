import { useState, useEffect } from 'react';
import isEmpty from 'lodash/isEmpty';
import messages from './messages';

export const generalFeedbackHooks = (generalFeedback, updateSettings) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [summary, setSummary] = useState({
    message: messages.noGeneralFeedbackSummary,
    values: {},
    intl: true,
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (isEmpty(generalFeedback)) {
      setSummary({ message: messages.noGeneralFeedbackSummary, values: {}, intl: true });
    } else {
      setSummary({
        message: generalFeedback,
        values: {},
        intl: false,
      });
    }
  }, [generalFeedback]);

  const handleChange = (event) => {
    updateSettings({ generalFeedback: event.target.value });
  };

  return {
    summary,
    handleChange,
  };
};
