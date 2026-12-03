import React, { createContext, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useDiscussionsContext } from '@src/pages-and-resources/discussions/DiscussionsProvider';

export const OpenedXConfigFormContext = createContext({});

const OpenedXConfigFormProvider = ({ children, value }) => {
  const { setHasValidationError } = useDiscussionsContext();

  useEffect(() => {
    setHasValidationError(!!value.isFormInvalid);
  }, [value.isFormInvalid]);

  return (
    <OpenedXConfigFormContext.Provider value={value}>
      {children}
    </OpenedXConfigFormContext.Provider>
  );
};

OpenedXConfigFormProvider.propTypes = {
  children: PropTypes.node.isRequired,
  value: PropTypes.shape({
    discussionTopicErrors: PropTypes.arrayOf(PropTypes.bool),
    validDiscussionTopics: PropTypes.arrayOf(PropTypes.shape({
      validTopics: PropTypes.arrayOf(PropTypes.shape({
        name: PropTypes.string,
        id: PropTypes.string,
      })),
      setValidDiscussionTopics: PropTypes.func,
    })),
    isFormInvalid: PropTypes.bool,
  }).isRequired,
};

export default OpenedXConfigFormProvider;
