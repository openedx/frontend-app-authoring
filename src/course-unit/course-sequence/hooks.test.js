import { renderHook, waitFor } from '@testing-library/react';

import { initializeMocks, makeWrapper } from '@src/testUtils';
import { getCourseSectionVerticalApiUrl } from '../data/api';
import { courseSectionVerticalMock } from '../__mocks__';
import { useSequenceNavigationMetadata } from './hooks';

const courseId = 'course-v1:edX+DemoX+Demo_Course';
const sequenceId = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[0].id;
const unitIds = courseSectionVerticalMock.xblock_info.ancestor_info.ancestors[0].child_info.children
  .map((child) => child.id);
const [nextSequenceId] = courseSectionVerticalMock.course_sequence_ids
  .filter((id) => id !== sequenceId);

let axiosMock;

const renderMetadataHook = (unitId, data = {}) => {
  axiosMock
    .onGet(getCourseSectionVerticalApiUrl(unitId))
    .reply(200, { ...courseSectionVerticalMock, ...data });
  return renderHook(
    () => useSequenceNavigationMetadata(courseId, sequenceId, unitId),
    { wrapper: makeWrapper() },
  );
};

describe('useSequenceNavigationMetadata', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('links to the next and previous units of the subsection', async () => {
    const { result } = renderMetadataHook(unitIds[1]);

    await waitFor(() => expect(result.current.nextLink).toBeDefined());
    expect(result.current.nextLink).toBe(`/course/${courseId}/container/${unitIds[2]}/${sequenceId}`);
    expect(result.current.previousLink).toBe(`/course/${courseId}/container/${unitIds[0]}/${sequenceId}`);
  });

  it('links to the next subsection after the last unit', async () => {
    const lastUnitId = unitIds[unitIds.length - 1];
    const { result } = renderMetadataHook(lastUnitId, { next_url: '%2Fcontainer%2Fnext-unit' });

    await waitFor(() => expect(result.current.nextLink).toBeDefined());
    expect(result.current.nextLink).toBe(`/course/${courseId}/container/next-unit/${nextSequenceId}`);
  });

  it('sets isLastUnit to true if no nextUrl is provided', async () => {
    const { result } = renderMetadataHook(unitIds[0], { next_url: null });

    await waitFor(() => expect(result.current.isFirstUnit).toBe(false));
    expect(result.current.isLastUnit).toBe(true);
  });

  it('sets isFirstUnit to true if no prevUrl is provided', async () => {
    const { result } = renderMetadataHook(unitIds[0], { prev_url: null });

    await waitFor(() => expect(result.current.isLastUnit).toBe(false));
    expect(result.current.isFirstUnit).toBe(true);
  });
});
