/**
 * "Ok" in the problem editor's save warning, with the real `EditorContainer`: the save it starts is the shell's own.
 * `index.test.tsx` mocks the shell for the whole file, so it cannot cover this.
 */
import React from 'react';
import type MockAdapter from 'axios-mock-adapter';
import userEvent from '@testing-library/user-event';
import { getConfig } from '@edx/frontend-platform';
import {
  act,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { renderWithProblemState, WithPendingImage } from '@src/editors/containers/ProblemEditor/problemEditorTestUtils';
import EditProblemView from './index';

jest.mock('./AnswerWidget', () =>
  function mockAnswerWidget() {
    return <div>AnswerWidget</div>;
  });
jest.mock('./SettingsWidget', () =>
  function mockSettingsWidget() {
    return <div>SettingsWidget</div>;
  });
jest.mock('./QuestionWidget', () =>
  function mockQuestionWidget() {
    return <div>QuestionWidget</div>;
  });
jest.mock('./ExplanationWidget', () =>
  function mockExplanationWidget() {
    return <div>ExplanationWidget</div>;
  });
jest.mock('@src/editors/sharedComponents/RawEditor', () =>
  function mockRawEditor() {
    return <div>RawEditor</div>;
  });

const studio = getConfig().STUDIO_BASE_URL;
const warning = 'No correct answer has been specified.';

// Saving this opens the warning, as no answer has any text
const problemState = {
  problemType: ProblemTypeKeys.NUMERIC,
  rawOLX: '<problem></problem>',
  answers: [{ id: 'A', title: '', correct: true }],
};

describe('EditProblemView "Ok" in the save warning', () => {
  let axiosMock: MockAdapter;
  const onSaved = jest.fn();
  const returnFunction = jest.fn(() => onSaved);
  const postedUrls = () => axiosMock.history.post.map((request) => request.url);

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    onSaved.mockClear();
    // The question's TinyMCE editor, which the content is read from on save
    (window as any).tinymce.get = jest.fn(() => [
      { id: 'question', getContent: () => '<p>Question?</p>', isDirty: () => false },
    ]);
  });

  const saveButton = () => screen.getByRole('button', { name: /save changes/i });

  const openWarning = async (user: ReturnType<typeof userEvent.setup>) => {
    await waitFor(() => expect(saveButton()).toBeEnabled());
    await user.click(saveButton());
    return screen.findByRole('button', { name: 'Ok' });
  };

  describe('for a new library problem', () => {
    const libraryId = 'lib:Org:lib1';
    const newBlockId = 'lb:Org:lib1:problem:new-block';
    const createUrl = `${studio}/api/libraries/v2/${libraryId}/blocks/`;
    const saveUrl = `${studio}/api/xblock/v2/xblocks/${newBlockId}/fields/`;

    const renderView = (ui = <EditProblemView returnFunction={returnFunction} />) =>
      renderWithProblemState(ui, { learningContextId: libraryId, blockId: '', problemState });

    it('creates the block, saves to it, then returns', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(createUrl).reply(200, { id: newBlockId, block_type: 'problem' });
      axiosMock.onPost(saveUrl).reply(200, { id: newBlockId });
      renderView();

      await user.click(await openWarning(user));

      await waitFor(() => expect(postedUrls()).toEqual([createUrl, saveUrl]));
      await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: newBlockId }));
      expect(JSON.parse(axiosMock.history.post[1].data).data).toContain('<p>Question?</p>');
    });

    it('shows why the block cannot be created, and saves nothing', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(createUrl).reply(400, ['Library is full']);
      renderView();

      await user.click(await openWarning(user));

      await waitFor(() => expect(postedUrls()).toEqual([createUrl]));
      expect(await screen.findByText(/There was an error creating the content.*Library is full/)).toBeInTheDocument();
      expect(onSaved).not.toHaveBeenCalled();
    });

    it('saves to the block it already created when tried again after the save failed', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(createUrl).reply(200, { id: newBlockId });
      axiosMock.onPost(saveUrl).replyOnce(500);
      axiosMock.onPost(saveUrl).reply(200, { id: newBlockId });
      renderView();

      await user.click(await openWarning(user));
      expect(await screen.findByText(/Content save failed/)).toBeInTheDocument();
      expect(postedUrls()).toEqual([createUrl, saveUrl]);
      await user.click(await openWarning(user));

      await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: newBlockId }));
      expect(postedUrls()).toEqual([createUrl, saveUrl, saveUrl]);
    });

    it('creates and saves once on a double click', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(createUrl).reply(200, { id: newBlockId });
      axiosMock.onPost(saveUrl).reply(200, { id: newBlockId });
      renderView();
      const ok = await openWarning(user);

      // Both clicks land before React renders again
      act(() => {
        ok.click();
        ok.click();
      });

      await waitFor(() => expect(postedUrls()).toEqual([createUrl, saveUrl]));
      await waitFor(() => expect(onSaved).toHaveBeenCalled());
      expect(onSaved).toHaveBeenCalledTimes(1);
    });

    it('uploads the images picked meanwhile to the new block', async () => {
      const user = userEvent.setup();
      const uploadUrl = `${studio}/api/libraries/v2/blocks/${newBlockId}/assets/static/pic.png`;
      axiosMock.onPost(createUrl).reply(200, { id: newBlockId });
      axiosMock.onPut(uploadUrl).reply(200, { path: 'static/pic.png', url: 'http://x/static/pic.png', size: 1 });
      axiosMock.onPost(saveUrl).reply(200, {});
      renderView(
        <WithPendingImage name="pic.png">
          <EditProblemView returnFunction={returnFunction} />
        </WithPendingImage>,
      );

      await user.click(await openWarning(user));

      await waitFor(() => expect(postedUrls()).toEqual([createUrl, saveUrl]));
      expect(axiosMock.history.put.map((request) => request.url)).toEqual([uploadUrl]);
      await waitFor(() => expect(onSaved).toHaveBeenCalled());
    });
  });

  describe('for an existing course problem', () => {
    const blockId = 'block-v1:Org+COURSE+RUN+type@problem+block@b1';
    const blockUrl = `${studio}/xblock/${blockId}`;

    beforeEach(() => {
      axiosMock.onGet(blockUrl).reply(200, { display_name: 'Saved title', data: '', metadata: {} });
      axiosMock.onGet(`${blockUrl}?fields=ancestorInfo`).reply(200, { ancestors: [{ id: 'unit-1' }] });
    });

    const renderView = () =>
      renderWithProblemState(<EditProblemView returnFunction={returnFunction} />, { blockId, problemState });

    it('saves once, with the title, closes the warning and returns', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(blockUrl).reply(200, { id: blockId });
      renderView();

      await user.click(await openWarning(user));

      await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: blockId }));
      expect(postedUrls()).toEqual([blockUrl]);
      expect(JSON.parse(axiosMock.history.post[0].data)).toMatchObject({
        data: expect.stringContaining('<p>Question?</p>'),
        metadata: { display_name: 'Saved title' },
      });
      await waitFor(() => expect(screen.queryByText(warning)).not.toBeInTheDocument());
    });

    it('shows one error if the save fails', async () => {
      const user = userEvent.setup();
      axiosMock.onPost(blockUrl).reply(500);
      renderView();

      await user.click(await openWarning(user));

      expect(await screen.findAllByText(/Content save failed/)).toHaveLength(1);
      expect(onSaved).not.toHaveBeenCalled();
    });
  });
});
