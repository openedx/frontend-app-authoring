import { getSiteConfig, mergeSiteConfig } from '@openedx/frontend-base';

import { initializeMocks } from '@src/testUtils';
import * as api from './api';

let axiosMock;

describe('library data API', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('URLs built on cmsBaseUrl', () => {
    const { cmsBaseUrl: testCmsBaseUrl } = getSiteConfig();

    afterEach(() => {
      mergeSiteConfig({ cmsBaseUrl: testCmsBaseUrl });
    });

    it.each([
      ['https://example.com', 'https://example.com'],
      ['https://example.com/', 'https://example.com'],
      ['https://example.com/studio', 'https://example.com/studio'],
      ['https://example.com/studio/', 'https://example.com/studio'],
    ])('keep a path and drop a trailing slash in a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
      mergeSiteConfig({ cmsBaseUrl });
      expect(api.getContentLibraryApiUrl('lib:org:1')).toBe(`${expected}/api/libraries/v2/lib:org:1/`);
      expect(api.getLibraryBlockMetadataUrl('lb:org:1:html:1')).toBe(
        `${expected}/api/libraries/v2/blocks/lb:org:1:html:1/`,
      );
      expect(api.getXBlockBaseApiUrl()).toBe(`${expected}/xblock/`);
    });
  });

  describe('createLibraryBlock', () => {
    it('should create library block', async () => {
      const libraryId = 'lib:org:1';
      const url = api.getCreateLibraryBlockUrl(libraryId);
      axiosMock.onPost(url).reply(200);
      await api.createLibraryBlock({
        libraryId,
        blockType: 'html',
        definitionId: '1',
      });

      expect(axiosMock.history.post[0].url).toEqual(url);
    });
  });

  describe('deleteLibraryBlock', () => {
    it('should delete a library block', async () => {
      const usageKey = 'lib:org:1';
      const url = api.getLibraryBlockMetadataUrl(usageKey);
      axiosMock.onDelete(url).reply(200);
      await api.deleteLibraryBlock({ usageKey });
      expect(axiosMock.history.delete[0].url).toEqual(url);
    });
  });

  describe('restoreLibraryBlock', () => {
    it('should restore a soft-deleted library block', async () => {
      const usageKey = 'lib:org:1';
      const url = api.getLibraryBlockRestoreUrl(usageKey);
      axiosMock.onPost(url).reply(200);
      await api.restoreLibraryBlock({ usageKey });
      expect(axiosMock.history.post[0].url).toEqual(url);
    });
  });

  describe('commitLibraryChanges', () => {
    it('should commit library changes', async () => {
      const libraryId = 'lib:org:1';
      const url = api.getCommitLibraryChangesUrl(libraryId);
      axiosMock.onPost(url).reply(200);

      await api.commitLibraryChanges(libraryId);

      expect(axiosMock.history.post[0].url).toEqual(url);
    });
  });

  describe('revertLibraryChanges', () => {
    it('should revert library changes', async () => {
      const libraryId = 'lib:org:1';
      const url = api.getCommitLibraryChangesUrl(libraryId);
      axiosMock.onDelete(url).reply(200);

      await api.revertLibraryChanges(libraryId);

      expect(axiosMock.history.delete[0].url).toEqual(url);
    });
  });

  describe('getBlockTypes', () => {
    it('should get block types metadata', async () => {
      const libraryId = 'lib:org:1';
      const url = api.getBlockTypesMetaDataUrl(libraryId);
      axiosMock.onGet(url).reply(200);

      await api.getBlockTypes(libraryId);

      expect(axiosMock.history.get[0].url).toEqual(url);
    });
  });

  it('should create collection', async () => {
    const libraryId = 'lib:org:1';
    const url = api.getLibraryCollectionsApiUrl(libraryId);

    axiosMock.onPost(url).reply(200);

    await api.createCollection(libraryId, {
      title: 'This is a test',
      description: 'This is only a test',
    });

    expect(axiosMock.history.post[0].url).toEqual(url);
  });

  it('should delete a container', async () => {
    const containerId = 'lct:org:lib1';
    const url = api.getLibraryContainerApiUrl(containerId);

    axiosMock.onDelete(url).reply(200);

    await api.deleteContainer(containerId);
    expect(axiosMock.history.delete[0].url).toEqual(url);
  });

  it('should restore a container', async () => {
    const containerId = 'lct:org:lib1';
    const url = api.getLibraryContainerRestoreApiUrl(containerId);

    axiosMock.onPost(url).reply(200);

    await api.restoreContainer(containerId);
  });

  it('should add components to unit', async () => {
    const componentId = 'lb:org:lib:html:1';
    const containerId = 'lct:org:lib:unit:1';
    const url = api.getLibraryContainerChildrenApiUrl(containerId);

    axiosMock.onPost(url).reply(200);

    await api.addComponentsToContainer(containerId, [componentId]);
    expect(axiosMock.history.post[0].url).toEqual(url);
  });

  it('should update container children', async () => {
    const containerId = 'lct:org:lib1';
    const url = api.getLibraryContainerChildrenApiUrl(containerId);

    axiosMock.onPatch(url).reply(200);

    await api.updateLibraryContainerChildren(containerId, ['test']);
    expect(axiosMock.history.patch[0].url).toEqual(url);
  });

  it('should remove container children', async () => {
    const containerId = 'lct:org:lib1';
    const url = api.getLibraryContainerChildrenApiUrl(containerId);

    axiosMock.onDelete(url).reply(200);

    await api.removeLibraryContainerChildren(containerId, ['test']);
    expect(axiosMock.history.delete[0].url).toEqual(url);
  });

  it('getContentLibraryV2List', async () => {
    const url = api.getContentLibraryV2ListApiUrl();

    axiosMock.onGet(url).reply(200, { some: 'data' });

    await api.getContentLibraryV2List({ type: 'complex' });
    expect(axiosMock.history.get[0].url).toEqual(url);
  });

  describe('getLibraryBlockDraftHistory', () => {
    it('should fetch draft history for a library block', async () => {
      const usageKey = 'lb:org:lib:html:1';
      const url = api.getLibraryBlockDraftHistoryUrl(usageKey);
      axiosMock.onGet(url).reply(200, []);

      await api.getLibraryBlockDraftHistory(usageKey);

      expect(axiosMock.history.get[0].url).toEqual(url);
    });
  });

  describe('getLibraryBlockPublishHistory', () => {
    it('should fetch publish history groups for a library block', async () => {
      const usageKey = 'lb:org:lib:html:1';
      const url = api.getLibraryBlockPublishHistoryUrl(usageKey);
      axiosMock.onGet(url).reply(200, []);

      await api.getLibraryBlockPublishHistory(usageKey);

      expect(axiosMock.history.get[0].url).toEqual(url);
    });
  });

  describe('getLibraryPublishHistoryEntries', () => {
    it('should fetch entries for a publish history group', async () => {
      const libraryId = 'lib:org:lib1';
      const entityKey = 'lb:org:lib:html:1';
      const publishGroupId = 'abc-123';
      const url = api.getLibraryPublishHistoryEntriesUrl(libraryId, entityKey, publishGroupId);
      axiosMock.onGet(url).reply(200, []);

      await api.getLibraryPublishHistoryEntries(libraryId, entityKey, publishGroupId);

      expect(axiosMock.history.get[0].url).toEqual(url);
    });
  });

  describe('getLibraryBlockCreationEntry', () => {
    it('should fetch the creation entry for a library block', async () => {
      const usageKey = 'lb:org:lib:html:1';
      const url = api.getLibraryBlockCreationEntryUrl(usageKey);
      axiosMock.onGet(url).reply(200, {});

      await api.getLibraryBlockCreationEntry(usageKey);

      expect(axiosMock.history.get[0].url).toEqual(url);
    });
  });

  describe('getLibraryContainerDraftHistory', () => {
    it('should fetch draft history for a library container', async () => {
      const containerKey = 'lct:org:lib:unit:1';
      const url = api.getLibraryContainerDraftHistoryUrl(containerKey);
      axiosMock.onGet(url).reply(200, []);

      await api.getLibraryContainerDraftHistory(containerKey);

      expect(axiosMock.history.get[0].url).toEqual(url);
    });
  });

  describe('getLibraryContainerPublishHistory', () => {
    it('should fetch publish history groups for a library container', async () => {
      const containerKey = 'lct:org:lib:unit:1';
      const url = api.getLibraryContainerPublishHistoryUrl(containerKey);
      axiosMock.onGet(url).reply(200, []);

      await api.getLibraryContainerPublishHistory(containerKey);

      expect(axiosMock.history.get[0].url).toEqual(url);
    });
  });

  describe('getLibraryContainerCreationEntry', () => {
    it('should fetch the creation entry for a library container', async () => {
      const containerKey = 'lct:org:lib:unit:1';
      const url = api.getLibraryContainerCreationEntryUrl(containerKey);
      axiosMock.onGet(url).reply(200, {});

      await api.getLibraryContainerCreationEntry(containerKey);

      expect(axiosMock.history.get[0].url).toEqual(url);
    });
  });
});
