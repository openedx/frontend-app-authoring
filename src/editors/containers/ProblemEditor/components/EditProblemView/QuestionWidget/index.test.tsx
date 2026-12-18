import React from 'react';
import { screen, initializeMocks } from '@src/testUtils';
import { renderWithProblemState, WithPendingImage } from '../../../problemEditorTestUtils';
import QuestionWidget from '.';

jest.mock('@src/editors/sharedComponents/TinyMceWidget', () => ({
  __esModule: true,
  default: ({ id, editorContentHtml, staticRootUrl, isLibrary, images }) => (
    <div>
      TinyMceWidget id={id} content={editorContentHtml} library={String(isLibrary)} root={String(staticRootUrl)}{' '}
      images={Object.keys(images).join(',')}
    </div>
  ),
}));

describe('QuestionWidget', () => {
  beforeEach(() => {
    initializeMocks();
  });

  test('renders the question in a TinyMCE editor', async () => {
    renderWithProblemState(<QuestionWidget />, { problemState: { question: 'This is my question' } });
    expect(screen.getByText('Question')).toBeInTheDocument();
    expect(
      await screen.findByText(/TinyMceWidget id=question content=This is my question library=false root=undefined/),
    )
      .toBeInTheDocument();
  });

  test('points static assets at the library block', async () => {
    const blockId = 'lb:Org:LIB:problem:test-block';
    renderWithProblemState(<QuestionWidget />, {
      learningContextId: 'lib:Org:LIB',
      blockId,
      problemState: { question: 'Q' },
    });
    expect(await screen.findByText(new RegExp(`library=true root=.*/library_assets/blocks/${blockId}/`)))
      .toBeInTheDocument();
  });

  test('offers the images picked while creating the problem', async () => {
    renderWithProblemState(
      <WithPendingImage name="picked.png">
        <QuestionWidget />
      </WithPendingImage>,
      {
        learningContextId: 'lib:Org:LIB',
        blockId: '',
      },
    );
    expect(await screen.findByText(/images=picked\.png/)).toBeInTheDocument();
  });
});
