import { getConfig } from '@edx/frontend-platform';
import { InsertDriveFile } from '@openedx/paragon/icons';
import {
  getSrc,
  getUploadConflicts,
  hasImagePreview,
  updateFileValues,
  RawFile,
} from './utils';

// Minimal shape needed by updateFileValues: contentType (for wrapperType
// classification), dateAdded (the field under test), locked, usageLocations.
const buildFile = (overrides: Partial<RawFile> = {}): RawFile => ({
  id: 'file1',
  displayName: 'file1.txt',
  contentType: 'text/plain',
  dateAdded: 'Aug 13, 2023 at 22:08 UTC',
  locked: false,
  usageLocations: [],
  ...overrides,
});

describe('updateFileValues - dateAdded conversion', () => {
  it('converts dateAdded to a numeric epoch timestamp (getTime), not a string', () => {
    const [result] = updateFileValues([buildFile()]);

    // The whole point of the fix: dateAdded should now be a plain number
    // (milliseconds since epoch), not a Date.toString()-style string like
    // "Sun Aug 13 2023 22:08:00 GMT+0000 (Coordinated Universal Time)".
    expect(typeof result.dateAdded).toBe('number');
  });

  it('produces a dateAdded value that matches the actual parsed date', () => {
    const [result] = updateFileValues([buildFile({ dateAdded: 'Aug 13, 2023 at 22:08 UTC' })]);

    // 'at' is stripped by the function before parsing (mirrors the API's
    // "MMM dd, yyyy at HH:mm UTC" format), so this is the expected
    // ground-truth timestamp for that input string.
    const expected = new Date('Aug 13, 2023 22:08 UTC').getTime();
    expect(result.dateAdded).toBe(expected);
  });

  it('sorts correctly by dateAdded across different weekdays (regression test for the toString() weekday bug)', () => {
    // Tue Jun 02 2026 (older) vs Mon Jun 08 2026 (6 days newer).
    // Under the old `.toString()` implementation, string-comparing
    // "Tue Jun 02 2026..." vs "Mon Jun 08 2026..." incorrectly said the
    // older Tuesday file was "newer", because "Mon" < "Tue" alphabetically.
    // With getTime(), comparison is purely numeric and always chronological.
    const olderFile = buildFile({ id: 'oldFile', dateAdded: 'Jun 02, 2026 at 10:00 UTC' });
    const newerFile = buildFile({ id: 'newFile', dateAdded: 'Jun 08, 2026 at 10:00 UTC' });

    const [updatedOlder, updatedNewer] = updateFileValues([olderFile, newerFile]);

    expect(updatedOlder.dateAdded).toBeLessThan(updatedNewer.dateAdded);
  });

  it('produces equal dateAdded values for two files uploaded in the same minute', () => {
    // getTime() doesn't fix ties on its own, it just makes sure ties are
    // only ever real ties (identical timestamps), not false mismatches
    // caused by string formatting. Tie-breaking itself is handled
    // separately by the sortFiles comparator in generic/utils.js.
    const fileA = buildFile({ id: 'fileA', dateAdded: 'Jul 08, 2026 at 00:11 UTC' });
    const fileB = buildFile({ id: 'fileB', dateAdded: 'Jul 08, 2026 at 00:11 UTC' });

    const [updatedA, updatedB] = updateFileValues([fileA, fileB]);

    expect(updatedA.dateAdded).toBe(updatedB.dateAdded);
  });
});

describe('getSrc / hasImagePreview', () => {
  const thumbnail = '/asset-v1:Org+Course+Run+type@thumbnail+block@photo-png.jpg';
  const externalUrl = 'https://studio.example.com/asset-v1:Org+Course+Run+type@asset+block@photo.png';

  it('uses the real thumbnail (not the full-size file) for an image with a thumbnail', () => {
    const file = { thumbnail, wrapperType: 'image', externalUrl };
    expect(hasImagePreview(file)).toBe(true);
    expect(getSrc(file)).toBe(`${getConfig().STUDIO_BASE_URL}${thumbnail}`);
  });

  it('uses the full-size image for an image without a thumbnail', () => {
    const file = { thumbnail: null, wrapperType: 'image', externalUrl };
    expect(hasImagePreview(file)).toBe(true);
    expect(getSrc(file)).toBe(externalUrl);
  });

  it.each(['image/tiff', 'image/tif', 'image/x-icon', 'image/vnd.microsoft.icon'])(
    'uses an icon, not the full-size file, for a %s image without a thumbnail',
    (contentType) => {
      const file = { thumbnail: null, wrapperType: 'image', contentType, externalUrl };
      expect(hasImagePreview(file)).toBe(false);
      expect(getSrc(file)).toBe(InsertDriveFile);
    },
  );

  it('still uses the thumbnail for a TIFF image that has one', () => {
    const file = { thumbnail, wrapperType: 'image', contentType: 'image/tiff', externalUrl };
    expect(hasImagePreview(file)).toBe(true);
    expect(getSrc(file)).toBe(`${getConfig().STUDIO_BASE_URL}${thumbnail}`);
  });

  it('uses an icon for a non-image file without a thumbnail', () => {
    const file = { thumbnail: null, wrapperType: 'document', externalUrl: 'https://studio.example.com/doc.pdf' };
    expect(hasImagePreview(file)).toBe(false);
    expect(getSrc(file)).toBe(InsertDriveFile);
  });
});

describe('getUploadConflicts', () => {
  const photo1 = new File(['1'], 'My Photo.png');
  const photo2 = new File(['2'], 'My_Photo.png');
  const other = new File(['3'], 'other.png');

  it('separates the files that would replace an existing file', () => {
    expect(getUploadConflicts([photo2, other], [
      { assetKey: 'My_Photo.png', existingDisplayName: 'My Photo.png' },
      { assetKey: 'other.png', existingDisplayName: null },
    ])).toEqual([[{ file: photo2, existingDisplayName: 'My Photo.png' }], [other]]);
  });

  it('finds files that would replace another one of the new files', () => {
    expect(getUploadConflicts([photo1, other, photo2], [
      { assetKey: 'My_Photo.png', existingDisplayName: null },
      { assetKey: 'other.png', existingDisplayName: null },
      { assetKey: 'My_Photo.png', existingDisplayName: null },
    ])).toEqual([[{ file: photo2, existingDisplayName: 'My Photo.png' }], [photo1, other]]);
  });
});
