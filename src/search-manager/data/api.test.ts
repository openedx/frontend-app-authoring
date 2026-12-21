import { initializeMocks } from '@src/testUtils';
import { getContentSearchConfig, getContentSearchConfigUrl } from './api';

const meilisearch = (indexName: string, apiKey = 'test-key') => ({
  engine: 'meilisearch',
  url: 'http://mock.meilisearch.local',
  indexName,
  apiKey,
});

describe('getContentSearchConfig', () => {
  it('reads the credential of each index', async () => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getContentSearchConfigUrl()).reply(200, {
      course_index_name: 'studio_course',
      library_index_name: 'studio_library',
      course: {
        engine: 'meilisearch',
        url: 'http://mock.meilisearch.local',
        index_name: 'studio_course',
        api_key: 'course-key',
      },
      library: {
        engine: 'meilisearch',
        url: 'http://mock.meilisearch.local',
        index_name: 'studio_library',
        api_key: 'library-key',
      },
      // Deprecated: repeats the course credential.
      url: 'http://mock.meilisearch.local',
      index_name: 'studio_course',
      api_key: 'course-key',
    });

    expect(await getContentSearchConfig()).toEqual({
      course: meilisearch('studio_course', 'course-key'),
      library: meilisearch('studio_library', 'library-key'),
    });
  });

  it('refuses a credential for an unknown engine', async () => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getContentSearchConfigUrl()).reply(200, {
      course: { engine: 'elasticsearch', url: 'http://es.local', index_name: 'studio_course', api_key: 'k' },
      library: {
        engine: 'meilisearch',
        url: 'http://mock.meilisearch.local',
        index_name: 'studio_library',
        api_key: 'k',
      },
    });

    await expect(getContentSearchConfig()).rejects.toThrow('Unsupported search engine: "elasticsearch"');
  });

  it('uses the top-level Meilisearch key for both indexes when the backend has no per-index credentials', async () => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getContentSearchConfigUrl()).reply(200, {
      url: 'http://mock.meilisearch.local',
      index_name: 'studio_course',
      course_index_name: 'studio_course',
      library_index_name: 'studio_library',
      api_key: 'test-key',
    });

    expect(await getContentSearchConfig()).toEqual({
      course: meilisearch('studio_course'),
      library: meilisearch('studio_library'),
    });
  });

  it('falls back to index_name for both when the backend has a single index', async () => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getContentSearchConfigUrl()).reply(200, {
      url: 'http://mock.meilisearch.local',
      index_name: 'studio_content',
      api_key: 'test-key',
    });

    expect(await getContentSearchConfig()).toEqual({
      course: meilisearch('studio_content'),
      library: meilisearch('studio_content'),
    });
  });
});
