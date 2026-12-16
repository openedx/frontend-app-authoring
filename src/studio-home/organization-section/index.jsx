import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Form, FormLabel } from '@openedx/paragon';
import { useIntl } from '@openedx/frontend-base';

import TypeaheadDropdown from '../../editors/sharedComponents/TypeaheadDropdown';
import { useOrganizationListData } from '../../generic/data/apiHooks';
import { getAuthoringPath } from '@src/paths';
import messages from '../messages';

const OrganizationSection = () => {
  const intl = useIntl();
  const location = useLocation();
  const navigate = useNavigate();
  const fieldName = 'org';
  const searchParams = new URLSearchParams(location.search);
  const orgURLValue = searchParams.get(fieldName) || '';
  const [inputValue, setInputValue] = useState('');
  const { data: organizations = [] } = useOrganizationListData();

  // We have to set value only after the list of organizations to be received to display the initial state correctly.
  useEffect(() => {
    if (organizations.length) {
      setInputValue(orgURLValue);
    }
  }, [orgURLValue, organizations]);

  const handleSubmit = () => {
    // The course list keeps its filters in the URL too: keep them, but start again at the first page.
    const newSearchParams = new URLSearchParams(location.search);
    newSearchParams.set(fieldName, inputValue);
    newSearchParams.delete('page');
    navigate({
      pathname: getAuthoringPath('/home'),
      search: `?${newSearchParams.toString()}`,
    });
  };

  return (
    <div className="organization-section">
      <h3 className="organization-section-title">
        {intl.formatMessage(messages.organizationTitle)}
      </h3>
      <Form.Group className="organization-section-form d-flex align-items-baseline">
        <FormLabel isInline className="organization-section-form-label">
          {intl.formatMessage(messages.organizationLabel)}
        </FormLabel>
        <TypeaheadDropdown
          readOnly={false}
          name="organizationSearch"
          value={inputValue}
          options={organizations}
          placeholder={intl.formatMessage(messages.organizationInputPlaceholder)}
          handleBlur={(e) => setInputValue(e.target.value)}
          handleChange={(value) => setInputValue(value)}
          noOptionsMessage={intl.formatMessage(messages.organizationInputNoOptions)}
          helpMessage=""
          errorMessage=""
          floatingLabel=""
        />
      </Form.Group>
      <Button onClick={handleSubmit}>
        {intl.formatMessage(messages.organizationSubmitBtnText)}
      </Button>
    </div>
  );
};

export default OrganizationSection;
