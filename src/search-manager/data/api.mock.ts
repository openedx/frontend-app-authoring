/* istanbul ignore file */
// eslint-disable-next-line import/no-extraneous-dependencies
import fetchMock from 'fetch-mock-jest';
import type { MultiSearchResponse } from 'meilisearch';
import mockLinksResult from './__mocks__/downstream-links.json';
import * as api from './api';

/**
 * Mock getContentSearchConfig()
 */
export async function mockContentSearchConfig(): ReturnType<typeof api.getContentSearchConfig> {
  const credential = {
    engine: 'meilisearch',
    url: 'http://mock.meilisearch.local',
    indexName: 'studio',
    apiKey: 'test-key',
  } as const;
  return { course: credential, library: credential };
}
mockContentSearchConfig.multisearchEndpointUrl = 'http://mock.meilisearch.local/multi-search';
mockContentSearchConfig.searchEndpointUrl = 'http://mock.meilisearch.local/indexes/studio/search';
mockContentSearchConfig.applyMock = () => (
  jest.spyOn(api, 'getContentSearchConfig').mockImplementation(mockContentSearchConfig)
);

/**
 * Mock all future Meilisearch searches with the given response.
 *
 * If you want to pass only the hits, use `hydrateSearchResult()` to create a full
 * MultiSearchResponse object.
 *
 * For a given test suite, this mock will stay in effect until you call it with
 * a different mock response, or you call `fetchMock.mockReset()`
 */
/**
 * Returns the values that a Meilisearch query filters `field` by (e.g. `usage_key`), wherever they are in the
 * filter, so search mocks don't depend on the position of each condition. `instant-meilisearch` writes each
 * condition as `"field"="value"`.
 */
export function getFilterValues(query: { filter?: unknown; } | undefined, field: string): string[] {
  const conditions = [query?.filter ?? []].flat(2);
  const prefix = `${JSON.stringify(field)}=`;
  return conditions
    .filter((condition): condition is string => typeof condition === 'string' && condition.startsWith(prefix))
    .map((condition) => JSON.parse(condition.slice(prefix.length)));
}

export function mockSearchResult(
  mockResponse: MultiSearchResponse,
  filterFn?: (requestData: any) => MultiSearchResponse,
) {
  fetchMock.post(mockContentSearchConfig.multisearchEndpointUrl, (_url, req) => {
    const requestData = JSON.parse((req.body ?? '') as string);
    const query = requestData?.queries[0]?.q ?? '';
    // We have to replace the query (search keywords) in the mock results with the actual query,
    // because otherwise Instantsearch will update the UI and change the query,
    // leading to unexpected results in the test cases.
    const newMockResponse = { ...mockResponse };
    newMockResponse.results[0].query = query;
    // And fake the required '_formatted' fields; it contains the highlighting <mark>...</mark> around matched words
    // eslint-disable-next-line no-underscore-dangle, no-param-reassign
    mockResponse.results[0]?.hits.forEach((hit) => {
      hit._formatted = { ...hit };
    });
    return filterFn?.(requestData) || newMockResponse;
  }, { overwriteRoutes: true });
}

/** Helper to create a full MultiSearchResponse object from an array of hits.
 * You can then pass the result to `mockSearchResult()`.
 */
export const hydrateSearchResult: (hits: any[]) => MultiSearchResponse = (hits) => ({
  results: [
    {
      hits,
      offset: 0,
      limit: 20,
      nbHits: 0,
      exhaustiveNbHits: true,
      processingTimeMs: 1,
      query: '',
      params: '',
      indexUid: 'studio',
    },
  ],
});

/**
 * Mock the block types returned by the API.
 */
export async function mockGetBlockTypes(
  mockResponse: 'noBlocks' | 'someBlocks' | 'moreBlocks',
) {
  const mockResponseMap = {
    noBlocks: {},
    someBlocks: { problem: 1, html: 2 },
    moreBlocks: {
      advanced: 8,
      discussion: 7,
      library: 6,
      drag_and_drop_v2: 5,
      openassessment: 4,
      html: 3,
      problem: 2,
      video: 1,
    },
  };
  jest.spyOn(api, 'fetchBlockTypes').mockResolvedValue(mockResponseMap[mockResponse]);
}
mockGetBlockTypes.applyMock = () => jest.spyOn(api, 'fetchBlockTypes').mockResolvedValue({});

export async function mockFetchIndexDocuments() {
  return mockLinksResult;
}

mockFetchIndexDocuments.applyMock = () => {
  fetchMock.post(
    mockContentSearchConfig.multisearchEndpointUrl,
    mockFetchIndexDocuments,
    { overwriteRoutes: true },
  );
};

/**
 * Mock the useGetContentHits
 */
export function mockGetContentHits(
  mockResponse: 'noHits' | 'someHits',
) {
  fetchMock.post(mockContentSearchConfig.multisearchEndpointUrl, () => {
    const mockResponseMap = {
      noHits: {
        hits: [],
        estimatedTotalHits: 0,
      },
      someHits: {
        hits: [{ usage_key: 'some-key' }, { usage_key: 'other-key' }],
        estimatedTotalHits: 2,
      },
    };
    return { results: [{ indexUid: 'studio', ...mockResponseMap[mockResponse] }] };
  });
}
