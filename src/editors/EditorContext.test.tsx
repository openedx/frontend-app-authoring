import React from 'react';
import { renderHook } from '@src/testUtils';
import { EditorContextProvider, useEditorContext, type EditorContextInit } from './EditorContext';
import { getEditorContextInit } from './editorTestRender';

const renderContext = (init: EditorContextInit) =>
  renderHook(() => useEditorContext(), {
    wrapper: ({ children }) => <EditorContextProvider {...init}>{children}</EditorContextProvider>,
  }).result.current;

describe('EditorContext', () => {
  it('holds the identity of a course block', () => {
    expect(renderContext({
      learningContextId: 'course-v1:Org+TS100+24',
      blockId: 'block-v1:Org+TS100+24+type@html+block@1',
      blockType: 'html',
    })).toEqual({
      learningContextId: 'course-v1:Org+TS100+24',
      blockId: 'block-v1:Org+TS100+24+type@html+block@1',
      blockType: 'html',
      isLibrary: false,
      shouldCreateBlock: false,
      editedTitle: null,
      setEditedTitle: expect.any(Function),
    });
  });

  it('has no block type unless given one', () => {
    const ctx = renderContext({ learningContextId: 'course-v1:Org+TS100+24', blockId: '' });
    expect(ctx.blockId).toEqual('');
    expect(ctx.blockType).toEqual('');
  });

  it.each([
    ['lib:Org:lib1', 'lb:Org:lib1:html:1', true],
    ['library-v1:Org+lib1', 'lib-block-v1:Org+lib1+type@html+block@1', true],
    ['course-v1:Org+TS100+24', 'lb:Org:lib1:html:1', true],
    ['course-v1:Org+TS100+24', 'block-v1:Org+TS100+24+type@html+block@1', false],
  ])('works out isLibrary for %s / %s', (learningContextId, blockId, isLibrary) => {
    expect(renderContext({ learningContextId, blockId, blockType: 'html' }).isLibrary).toBe(isLibrary);
  });

  it('knows when a new block is being created', () => {
    expect(renderContext({ learningContextId: 'lib:Org:lib1', blockId: '', blockType: 'html' }).shouldCreateBlock)
      .toBe(true);
    expect(renderContext({ learningContextId: 'lib:Org:lib1', blockId: '' }).shouldCreateBlock).toBe(false);
    expect(
      renderContext({ learningContextId: 'lib:Org:lib1', blockId: 'lb:Org:lib1:html:1', blockType: 'html' })
        .shouldCreateBlock,
    ).toBe(false);
  });
});

describe('getEditorContextInit (editor test helper)', () => {
  it('defaults to an html block in the test course', () => {
    expect(getEditorContextInit()).toEqual({
      learningContextId: 'course-v1:Org+COURSE+RUN',
      blockId: 'block-v1:Org+COURSE+RUN+type@html+block@test-block',
      blockType: 'html',
    });
  });

  it('defaults to a library block in a library', () => {
    expect(getEditorContextInit({ learningContextId: 'lib:Org:lib1', blockType: 'problem' }).blockId)
      .toEqual('lb:Org:lib1:problem:test-block');
  });

  it('uses the values it is given', () => {
    const init = {
      learningContextId: 'course-v1:Org+TS100+24',
      blockId: 'block-v1:Org+TS100+24+type@video+block@1',
      blockType: 'video',
    };
    expect(getEditorContextInit(init)).toEqual(init);
    expect(getEditorContextInit({ blockId: '' })).toEqual(expect.objectContaining({ blockId: '' }));
  });
});
