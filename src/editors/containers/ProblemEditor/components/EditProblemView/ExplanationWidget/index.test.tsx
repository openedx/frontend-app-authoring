import React from 'react';
import { screen, initializeMocks } from '@src/testUtils';
import { renderWithProblemState, WithPendingImage } from '../../../problemEditorTestUtils';
import ExplanationWidget from '.';

jest.mock('@src/editors/sharedComponents/TinyMceWidget', () => ({
  __esModule: true,
  default: ({ id, editorContentHtml, isLibrary, staticRootUrl, images }) => (
    <div>
      TinyMceWidget id={id} content={editorContentHtml} library={String(isLibrary)} root={String(staticRootUrl)}{' '}
      images={Object.keys(images).join(',')}
    </div>
  ),
}));

describe('ExplanationWidget', () => {
  beforeEach(() => {
    initializeMocks();
  });

  test('renders the explanation in a TinyMCE editor', async () => {
    renderWithProblemState(<ExplanationWidget />, {
      problemState: { settings: { solutionExplanation: 'This is my solution' } },
    });
    expect(screen.getByText('Explanation')).toBeInTheDocument();
    expect(screen.getByText('Provide an explanation for the correct answer')).toBeInTheDocument();
    expect(await screen.findByText(/TinyMceWidget id=solution content=This is my solution library=false/))
      .toBeInTheDocument();
  });

  test('points static assets at the library block', async () => {
    const blockId = 'lb:Org:LIB:problem:test-block';
    renderWithProblemState(<ExplanationWidget />, { learningContextId: 'lib:Org:LIB', blockId });
    expect(await screen.findByText(new RegExp(`library=true root=.*/library_assets/blocks/${blockId}/`)))
      .toBeInTheDocument();
  });

  test('offers the images picked while creating the problem', async () => {
    renderWithProblemState(
      <WithPendingImage name="picked.png">
        <ExplanationWidget />
      </WithPendingImage>,
      {
        learningContextId: 'lib:Org:LIB',
        blockId: '',
      },
    );
    expect(await screen.findByText(/images=picked\.png/)).toBeInTheDocument();
  });
});
