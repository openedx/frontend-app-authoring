import React from 'react';
import { screen, initializeMocks } from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import ErrorPage from './ErrorPage';

const learningContextId = 'course-v1:edX+DemoX+Demo_Course';
const blockId = 'block-v1:edX+DemoX+Demo_Course+type@html+block@abc';
const studioEndpointUrl = 'http://fakeurl.com';
const ancestorsUrl = `${studioEndpointUrl}/xblock/${blockId}?fields=ancestorInfo`;

const renderPage = (props: { message?: string; } = {}) =>
  editorRender(
    <ErrorPage learningContextId={learningContextId} studioEndpointUrl={studioEndpointUrl} {...props} />,
    { learningContextId, blockId, studioEndpointUrl },
  );

describe('Editor Page', () => {
  let axiosMock;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('only has a "Try again" button when there is no learning context', () => {
    editorRender(
      <ErrorPage learningContextId="" studioEndpointUrl={studioEndpointUrl} />,
      { learningContextId, blockId: null, studioEndpointUrl },
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Return to/ })).not.toBeInTheDocument();
  });

  it('offers to return to the course outline while the unit is unknown', async () => {
    axiosMock.onGet(ancestorsUrl).reply(500);
    renderPage();
    expect(screen.getByRole('button', { name: 'Return to course outline' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('offers to return to the unit page once the unit is known', async () => {
    axiosMock.onGet(ancestorsUrl).reply(200, { ancestors: [{ id: 'SomeID' }] });
    renderPage();
    expect(await screen.findByRole('button', { name: 'Return to unit page' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('shows the custom message', () => {
    axiosMock.onGet(ancestorsUrl).reply(500);
    renderPage({ message: 'cUStomMEssagE' });
    expect(screen.getByText('cUStomMEssagE')).toBeInTheDocument();
  });
});
