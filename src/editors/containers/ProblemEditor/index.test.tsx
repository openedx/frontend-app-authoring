import React from 'react';
import type MockAdapter from 'axios-mock-adapter';
import { focusManager, type QueryClient } from '@tanstack/react-query';
import {
  act,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import { useBlockTitle } from '@src/editors/data/apiHooks';
import * as urls from '@src/editors/data/services/cms/urls';
import { ProblemTypes } from '@src/editors/data/constants/problem';

import ProblemEditor from './index';
import { useProblemState } from './ProblemStateContext';
import messages from './messages';
import { advancedProblemOlX, blankProblemOLX } from './data/mockData/olxTestData';

// How many times the type selection was mounted: more than once means the form started over.
const mockMounts = { selectType: 0 };

// Mock child components for easy selection, showing the bits of state the editor seeded
jest.mock('./components/SelectTypeModal', () =>
  function MockSelectTypeModal(props: any) {
    const { state } = useProblemState();
    React.useEffect(() => {
      mockMounts.selectType += 1;
    }, []);
    return (
      <div>
        SelectTypeModal {props.onClose && 'withOnClose'} {props.openAdvanced && 'openAdvanced'}{' '}
        maxAttempts={String(state.defaultSettings.maxAttempts)}
      </div>
    );
  });
jest.mock('./components/EditProblemView', () =>
  function MockEditProblemView(props: any) {
    const { state } = useProblemState();
    const title = useBlockTitle();
    return (
      <div>
        EditProblemView {props.returnFunction && 'withReturnFunction'} type={state.problemType} title={title}
      </div>
    );
  });

const studioEndpointUrl = 'http://studio.test';
const courseId = 'course-v1:Org+COURSE+RUN';
const blockId = 'block-v1:Org+COURSE+RUN+type@problem+block@test-block';
const libraryId = 'lib:Org:LIB';
const libraryBlockId = 'lb:Org:LIB:problem:test-block';

const blockFields = (data: string) => ({
  id: blockId,
  display_name: 'Saved title',
  data,
  metadata: {},
});

describe('ProblemEditor', () => {
  const baseProps = {
    onClose: jest.fn(),
    returnFunction: jest.fn(),
  };
  let axiosMock: MockAdapter;

  const renderCourseEditor = (props = {}) =>
    editorRender(<ProblemEditor {...baseProps} {...props} />, {
      learningContextId: courseId,
      blockId,
      blockType: 'problem',
      studioEndpointUrl,
    });

  const mockAdvancedSettings = () =>
    axiosMock.onGet(urls.courseAdvanceSettings({ studioEndpointUrl, learningContextId: courseId })).reply(200, {
      max_attempts: { value: 3 },
      showanswer: { value: 'always' },
      unrelated: { value: 'x' },
    });

  let queryClient: QueryClient;

  beforeEach(() => {
    ({ axiosMock, queryClient } = initializeMocks());
    mockMounts.selectType = 0;
  });

  const advancedSettingsRequests = () =>
    axiosMock.history.get.filter((request) => request.url?.includes('advanced_settings'));

  it('shows the block failed message at once, without trying the request again', async () => {
    // The app retries failed queries by default; the editor's queries must not.
    queryClient.setDefaultOptions({ queries: { retry: 3, retryDelay: 0 } });
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).replyOnce(500);
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    mockAdvancedSettings();
    renderCourseEditor();
    expect(await screen.findByText(messages.blockFailed.defaultMessage)).toBeInTheDocument();
    expect(axiosMock.history.get.filter((request) => request.url === urls.block({ studioEndpointUrl, blockId })))
      .toHaveLength(1);
  });

  it('carries on without the course defaults at once, without trying the request again', async () => {
    queryClient.setDefaultOptions({ queries: { retry: 3, retryDelay: 0 } });
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    axiosMock.onGet(urls.courseAdvanceSettings({ studioEndpointUrl, learningContextId: courseId })).replyOnce(500);
    mockAdvancedSettings();
    renderCourseEditor();
    expect(await screen.findByText(/maxAttempts=undefined/)).toBeInTheDocument();
    expect(advancedSettingsRequests()).toHaveLength(1);
  });

  it('looks up the unit alongside the block, without waiting for it', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(() => new Promise(() => {}));
    axiosMock.onGet(urls.blockAncestor({ studioEndpointUrl, blockId })).reply(200, { ancestors: [] });
    mockAdvancedSettings();
    renderCourseEditor();
    await waitFor(() =>
      expect(
        axiosMock.history.get.some((request) => request.url === urls.blockAncestor({ studioEndpointUrl, blockId })),
      ).toBe(true)
    );
    expect(screen.getByText('Loading Problem Editor')).toBeInTheDocument();
  });

  it('does not ask again for course defaults that failed when the window gets the focus back', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    axiosMock.onGet(urls.courseAdvanceSettings({ studioEndpointUrl, learningContextId: courseId })).reply(500);
    renderCourseEditor();
    expect(await screen.findByText(/SelectTypeModal/)).toBeInTheDocument();

    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    focusManager.setFocused(undefined);

    // Give a refetch, if one was started, the time to show.
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    expect(advancedSettingsRequests()).toHaveLength(1);
    expect(screen.getByText(/SelectTypeModal/)).toBeInTheDocument();
    expect(mockMounts.selectType).toEqual(1);
  });

  it('keeps the form when course defaults that failed are fetched again', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    // A failing request that takes a little while, as a real one does.
    axiosMock.onGet(urls.courseAdvanceSettings({ studioEndpointUrl, learningContextId: courseId })).reply(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve([500]), 20);
        }),
    );
    renderCourseEditor();
    expect(await screen.findByText(/SelectTypeModal/)).toBeInTheDocument();

    // Nothing in the editor does this today; the form must survive it anyway.
    act(() => {
      void queryClient.refetchQueries(); // eslint-disable-line no-void
    });

    await waitFor(() => expect(advancedSettingsRequests()).toHaveLength(2));
    await waitFor(() => expect(queryClient.isFetching()).toEqual(0));
    expect(screen.getByText(/SelectTypeModal/)).toBeInTheDocument();
    expect(mockMounts.selectType).toEqual(1);
  });

  it('renders a spinner while the block loads', () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(() => new Promise(() => {}));
    mockAdvancedSettings();
    renderCourseEditor();
    const spinnerText = screen.getByText('Loading Problem Editor');
    expect(spinnerText.parentElement).toHaveClass('pgn__spinner');
  });

  it('renders a spinner while the course defaults load', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    axiosMock.onGet(urls.courseAdvanceSettings({ studioEndpointUrl, learningContextId: courseId }))
      .reply(() => new Promise(() => {}));
    renderCourseEditor();
    expect(await screen.findByText('Loading Problem Editor')).toBeInTheDocument();
    expect(screen.queryByText(/SelectTypeModal/)).not.toBeInTheDocument();
  });

  it('renders the block failed message when the block cannot be loaded', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(500);
    mockAdvancedSettings();
    renderCourseEditor();
    expect(await screen.findByText(messages.blockFailed.defaultMessage)).toBeInTheDocument();
  });

  it('renders the type selection for a blank problem, with the course defaults', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    mockAdvancedSettings();
    renderCourseEditor();
    expect(await screen.findByText(/SelectTypeModal withOnClose/)).toBeInTheDocument();
    expect(screen.getByText(/maxAttempts=3/)).toBeInTheDocument();
  });

  it('carries on without the course defaults if they cannot be loaded', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    axiosMock.onGet(urls.courseAdvanceSettings({ studioEndpointUrl, learningContextId: courseId })).reply(500);
    renderCourseEditor();
    expect(await screen.findByText(/SelectTypeModal/)).toBeInTheDocument();
    expect(screen.getByText(/maxAttempts=undefined/)).toBeInTheDocument();
  });

  it('opens the type selection on the advanced types when asked to', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    mockAdvancedSettings();
    renderCourseEditor({ extraProps: { problemType: 'advanced' } });
    expect(await screen.findByText(/SelectTypeModal withOnClose openAdvanced/)).toBeInTheDocument();
  });

  it('renders the editor for an existing problem', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(advancedProblemOlX.rawOLX));
    mockAdvancedSettings();
    renderCourseEditor();
    expect(await screen.findByText(/EditProblemView withReturnFunction type=advanced title=Saved title/))
      .toBeInTheDocument();
  });

  it('applies a problem type chosen up front, and its title', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId })).reply(200, blockFields(blankProblemOLX.rawOLX));
    mockAdvancedSettings();
    renderCourseEditor({ extraProps: { problemType: 'numericalresponse' } });
    const expected =
      `EditProblemView withReturnFunction type=numericalresponse title=${ProblemTypes.numericalresponse.title}`;
    expect(await screen.findByText(expected)).toBeInTheDocument();
  });

  it('does not request the course defaults for a library block', async () => {
    axiosMock.onGet(urls.block({ studioEndpointUrl, blockId: libraryBlockId }))
      .reply(200, { ...blockFields(blankProblemOLX.rawOLX), id: libraryBlockId });
    editorRender(<ProblemEditor {...baseProps} />, {
      learningContextId: libraryId,
      blockId: libraryBlockId,
      blockType: 'problem',
      studioEndpointUrl,
    });
    expect(await screen.findByText(/SelectTypeModal/)).toBeInTheDocument();
    expect(axiosMock.history.get.some(request => request.url?.includes('advanced_settings'))).toBe(false);
  });

  it('shows the type selection when creating a new library block', async () => {
    editorRender(<ProblemEditor {...baseProps} />, {
      learningContextId: libraryId,
      blockId: '',
      blockType: 'problem',
      studioEndpointUrl,
    });
    expect(await screen.findByText(/SelectTypeModal/)).toBeInTheDocument();
  });
});
