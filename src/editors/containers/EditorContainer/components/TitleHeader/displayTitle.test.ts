import { getDisplayTitle } from './displayTitle';

describe('getDisplayTitle', () => {
  it('is the block title when there is one', () => {
    expect(getDisplayTitle('problem', 'My problem')).toEqual('My problem');
  });

  it('keeps an empty title', () => {
    expect(getDisplayTitle('problem', '')).toEqual('');
  });

  it('is "Text" for an html block with no title', () => {
    expect(getDisplayTitle('html', null)).toEqual('Text');
  });

  it('is the capitalized block type for other blocks with no title', () => {
    expect(getDisplayTitle('video', null)).toEqual('Video');
  });

  it('is the title as it is when there is no block type', () => {
    expect(getDisplayTitle('', null)).toBeNull();
    expect(getDisplayTitle(null, 'Title')).toEqual('Title');
  });
});
