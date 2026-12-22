import React from 'react';
import { IntlProvider, initializeMockApp, SiteProvider } from '@openedx/frontend-base';
import { render } from '@testing-library/react';

import TaxonomyDetailSideCard from './TaxonomyDetailSideCard';

const data = {
  id: 1,
  name: 'Taxonomy 1',
  description: 'This is a description',
};

const TaxonomyCardComponent = ({ taxonomy }) => (
  <SiteProvider>
    <IntlProvider locale="en" messages={{}}>
      <TaxonomyDetailSideCard taxonomy={taxonomy} />
    </IntlProvider>
  </SiteProvider>
);

TaxonomyCardComponent.propTypes = TaxonomyDetailSideCard.propTypes;

describe('<TaxonomyDetailSideCard/>', () => {
  beforeEach(async () => {
    initializeMockApp({
      authenticatedUser: {
        userId: 3,
        username: 'abc123',
        administrator: true,
        roles: [],
      },
    });
  });

  it('should render title and description of the card', () => {
    const { getByText } = render(<TaxonomyCardComponent taxonomy={data} />);
    expect(getByText(data.name)).toBeInTheDocument();
    expect(getByText(data.description)).toBeInTheDocument();
  });
});
