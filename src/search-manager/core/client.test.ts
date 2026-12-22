import fetchMock from 'fetch-mock-jest';

import { createSearchClient, type SearchCredential } from './client';
import { searchFilter } from './filters';

const credential: SearchCredential = {
  engine: 'meilisearch',
  url: 'http://search.test',
  indexName: 'studio',
  apiKey: 'test-key',
};
const multiSearchUrl = 'http://search.test/multi-search';
const facetSearchUrl = 'http://search.test/indexes/studio/facet-search';

const meilisearchResult = (overrides: Record<string, any> = {}) => ({
  indexUid: 'studio',
  hits: [],
  query: '',
  processingTimeMs: 0,
  limit: 21,
  offset: 0,
  estimatedTotalHits: 0,
  ...overrides,
});

/** The body and headers of the last request sent to the engine. */
const lastRequest = () => {
  const [, init] = fetchMock.lastCall()!;
  return { body: JSON.parse(init!.body as string), headers: new Headers(init!.headers) };
};

describe('createSearchClient', () => {
  afterEach(() => {
    fetchMock.mockReset();
  });

  it('sends a search to the index of the credential, with its key', async () => {
    fetchMock.post(multiSearchUrl, { results: [meilisearchResult()] });
    const client = createSearchClient(credential);

    await client.searchClient.search([client.searchRequest({ params: { query: 'test' } })]);

    const { body, headers } = lastRequest();
    expect(headers.get('Authorization')).toBe('Bearer test-key');
    expect(body.queries).toHaveLength(1);
    expect(body.queries[0]).toMatchObject({ indexUid: 'studio', q: 'test' });
    expect(body.queries[0].sort).toBeUndefined();
  });

  it('translates the search parameters', async () => {
    fetchMock.post(multiSearchUrl, { results: [meilisearchResult()] });
    const client = createSearchClient(credential);

    await client.searchClient.search([client.searchRequest({
      sort: [{ field: 'display_name', direction: 'asc' }],
      params: {
        query: 'test',
        facetFilters: searchFilter()
          .eq('context_key', 'lib:org:lib')
          .anyOf('block_type', ['html', 'problem'])
          .not('publish_status', 'never')
          .build(),
        hitsPerPage: 20,
        page: 2,
        attributesToSnippet: ['description'],
        restrictSearchableAttributes: ['tags.taxonomy'],
      },
    })]);

    expect(lastRequest().body.queries[0]).toMatchObject({
      indexUid: 'studio',
      sort: ['display_name:asc'],
      filter: [
        '"context_key"="lib:org:lib"',
        ['"block_type"="html"', '"block_type"="problem"'],
        '"publish_status"!="never"',
      ],
      // One more hit than the page, to know if there is a next page
      limit: 21,
      offset: 40,
      attributesToCrop: ['description'],
      attributesToSearchOn: ['tags.taxonomy'],
    });
  });

  it('returns the response in InstantSearch format', async () => {
    fetchMock.post(multiSearchUrl, {
      results: [meilisearchResult({
        hits: [
          { id: '1', display_name: 'One', _formatted: { display_name: 'One' } },
          { id: '2', display_name: 'Two', _formatted: { display_name: 'Two' } },
          { id: '3', display_name: 'Three', _formatted: { display_name: 'Three' } },
        ],
        limit: 3,
        estimatedTotalHits: 30,
        facetDistribution: { block_type: { html: 2, problem: 1 } },
      })],
    });
    const client = createSearchClient(credential);

    const { results } = await client.searchClient.search([client.searchRequest({
      params: { hitsPerPage: 2, facets: ['block_type'] },
    })]);

    expect(results[0]).toMatchObject({
      nbHits: 30,
      page: 0,
      // The extra hit tells that there is a next page
      nbPages: 2,
      hitsPerPage: 2,
      facets: { block_type: { html: 2, problem: 1 } },
    });
    expect(results[0].hits.map((hit) => hit.id)).toEqual(['1', '2']);
    // eslint-disable-next-line no-underscore-dangle
    expect(results[0].hits[0]._highlightResult.display_name.value).toBe('One');
  });

  it('does not cache responses', async () => {
    fetchMock.post(multiSearchUrl, { results: [meilisearchResult({ hits: [{ id: 'old' }] })] });
    const client = createSearchClient(credential);
    const request = client.searchRequest({ params: { query: 'test' } });
    await client.searchClient.search([request]);

    fetchMock.post(multiSearchUrl, { results: [meilisearchResult({ hits: [{ id: 'new' }] })] }, {
      overwriteRoutes: true,
    });
    const { results } = await client.searchClient.search([request]);

    expect(fetchMock).toHaveFetchedTimes(2, multiSearchUrl);
    expect(results[0].hits.map((hit) => hit.id)).toEqual(['new']);
  });

  it('searches facet values', async () => {
    fetchMock.post(facetSearchUrl, {
      facetHits: [{ value: 'Taxonomy > Tag', count: 3 }],
      facetQuery: 'Taxonomy',
      processingTimeMs: 0,
    });
    const client = createSearchClient(credential);

    const [result] = await client.searchClient.searchForFacetValues([client.searchRequest({
      params: {
        facetName: 'tags.level0',
        facetQuery: 'Taxonomy',
        query: 'test',
        facetFilters: searchFilter().eq('context_key', 'lib:org:lib').build(),
      },
    })]);

    expect(lastRequest().body).toMatchObject({
      facetName: 'tags.level0',
      facetQuery: 'Taxonomy',
      q: 'test',
      filter: ['"context_key"="lib:org:lib"'],
    });
    expect(result.facetHits).toEqual([expect.objectContaining({ value: 'Taxonomy > Tag', count: 3 })]);
  });

  it('uses the URL, index and key of each credential', async () => {
    fetchMock.post('http://other.test/multi-search', { results: [meilisearchResult({ indexUid: 'library' })] });
    const client = createSearchClient({ ...credential, url: 'http://other.test', indexName: 'library', apiKey: 'k2' });

    await client.searchClient.search([client.searchRequest({ params: {} })]);

    const { body, headers } = lastRequest();
    expect(headers.get('Authorization')).toBe('Bearer k2');
    expect(body.queries[0].indexUid).toBe('library');
  });

  it('throws for an engine it has no client for', () => {
    const typesense = { ...credential, engine: 'typesense' } as unknown as SearchCredential;

    expect(() => createSearchClient(typesense)).toThrow('Unsupported search engine: "typesense"');
  });
});
