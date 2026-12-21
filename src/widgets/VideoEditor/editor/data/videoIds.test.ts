import { isEdxVideo } from './videoIds';

describe('isEdxVideo', () => {
  it('returns true if id is in uuid4 format', () => {
    const id = 'c2afd8c8-3329-4dfc-95be-4ee6d986c3e5';
    expect(isEdxVideo(id)).toEqual(true);
  });
  it('returns false if id is not in uuid4 format', () => {
    const id = 'someB-ad-Id';
    expect(isEdxVideo(id)).toEqual(false);
  });
});
