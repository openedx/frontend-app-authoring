import React from 'react';
import { getSiteConfig } from '@openedx/frontend-base';
import { screen, initializeMocks, renderRoutes } from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import { EditorContextProvider } from '@src/editors/EditorContext';
import { userEvent } from '@testing-library/user-event';
import ErrorPage from './ErrorPage';

const learningContextId = 'course-v1:edX+DemoX+Demo_Course';
const blockId = 'block-v1:edX+DemoX+Demo_Course+type@html+block@abc';
const unitId = 'block-v1:edX+DemoX+Demo_Course+type@vertical+block@unit';
const ancestorsUrl = () => `${getSiteConfig().cmsBaseUrl}/xblock/${blockId}?fields=ancestorInfo`;

const renderPage = (props: { message?: string; } = {}) =>
  editorRender(
    <ErrorPage learningContextId={learningContextId} {...props} />,
    { learningContextId, blockId },
  );

/** The error page on the route at `pagePath`, in a route tree where every other path renders "Elsewhere". */
const renderPageAt = (pagePath: string, context: { learningContextId: string; blockId: string; }) =>
  renderRoutes([
    {
      path: pagePath,
      element: (
        <EditorContextProvider {...context} blockType="html">
          <ErrorPage learningContextId={context.learningContextId} />
        </EditorContextProvider>
      ),
    },
    { path: '*', element: <p>Elsewhere</p> },
  ], pagePath);

describe('Editor Page', () => {
  let axiosMock;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('only has a "Try again" button when there is no learning context', () => {
    editorRender(
      <ErrorPage learningContextId="" />,
      { learningContextId, blockId: '' },
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Return to/ })).not.toBeInTheDocument();
  });

  it('offers to return to the course outline while the unit is unknown', async () => {
    axiosMock.onGet(ancestorsUrl()).reply(500);
    renderPage();
    expect(screen.getByRole('button', { name: 'Return to course outline' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('offers to return to the unit page once the unit is known', async () => {
    axiosMock.onGet(ancestorsUrl()).reply(200, { ancestors: [{ id: 'SomeID' }] });
    renderPage();
    expect(await screen.findByRole('button', { name: 'Return to unit page' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('shows the custom message', () => {
    axiosMock.onGet(ancestorsUrl()).reply(500);
    renderPage({ message: 'cUStomMEssagE' });
    expect(screen.getByText('cUStomMEssagE')).toBeInTheDocument();
  });

  describe('the way back', () => {
    const { location } = window;
    const reload = jest.fn();
    const assign = jest.fn();

    beforeEach(() => {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: {
          href: location.href,
          origin: location.origin,
          pathname: location.pathname,
          search: location.search,
          hash: location.hash,
          assign,
          reload,
        },
      });
    });

    afterEach(() => {
      Object.defineProperty(window, 'location', { configurable: true, value: location });
    });

    it('goes to the unit page through the router', async () => {
      axiosMock.onGet(ancestorsUrl()).reply(200, { ancestors: [{ id: unitId }] });
      const { router } = renderPageAt(`/course/${learningContextId}/editor/html/${blockId}`, {
        learningContextId,
        blockId,
      });

      await userEvent.click(await screen.findByRole('button', { name: 'Return to unit page' }));

      expect(router.state.location.pathname).toEqual(`/course/${learningContextId}/container/${unitId}`);
      expect(await screen.findByText('Elsewhere')).toBeInTheDocument();
      expect(assign).not.toHaveBeenCalled();
      expect(reload).not.toHaveBeenCalled();
    });

    it('starts the unit page over when the editor is open over it', async () => {
      axiosMock.onGet(ancestorsUrl()).reply(200, { ancestors: [{ id: unitId }] });
      const unitPagePath = `/course/${learningContextId}/container/${unitId}/sequence-id`;
      const { router } = renderPageAt(unitPagePath, { learningContextId, blockId });

      await userEvent.click(await screen.findByRole('button', { name: 'Return to unit page' }));

      expect(reload).toHaveBeenCalled();
      expect(router.state.location.pathname).toEqual(unitPagePath);
    });

    it('goes to the course outline through the router', async () => {
      const { router } = renderPageAt(`/course/${learningContextId}/editor/html`, { learningContextId, blockId: '' });

      await userEvent.click(screen.getByRole('button', { name: 'Return to course outline' }));

      expect(router.state.location.pathname).toEqual(`/course/${learningContextId}`);
      expect(assign).not.toHaveBeenCalled();
    });

    it('loads a v1 library\'s page from legacy Studio', async () => {
      const libraryId = 'library-v1:edX+TestLib';
      renderPageAt('/library-editor', {
        learningContextId: libraryId,
        blockId: 'lib-block-v1:edX+TestLib+type@html+block@abc',
      });

      await userEvent.click(screen.getByRole('button', { name: 'Return to library outline' }));

      expect(assign).toHaveBeenCalledWith(`${getSiteConfig().cmsBaseUrl}/library/${libraryId}`);
    });
  });
});
