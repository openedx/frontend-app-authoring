import { joinHeadline, splitHeadline } from './openlmsHeadline';

describe('openlmsHeadline', () => {
  it('round-trips title, description and body', () => {
    const html = joinHeadline({ title: 'Midterm moved', description: 'Now on Friday.', body: '<p>Details</p>' });
    expect(html).toBe(
      '<h2 data-openlms="title">Midterm moved</h2><p data-openlms="description">Now on Friday.</p><p>Details</p>',
    );
    expect(splitHeadline(html)).toEqual({ title: 'Midterm moved', description: 'Now on Friday.', body: '<p>Details</p>' });
  });

  it('escapes HTML in the plain-text fields', () => {
    const html = joinHeadline({ title: '<script>x</script> & "co"', description: '', body: '' });
    expect(html).toBe('<h2 data-openlms="title">&lt;script&gt;x&lt;/script&gt; &amp; &quot;co&quot;</h2>');
    expect(splitHeadline(html).title).toBe('<script>x</script> & "co"');
  });

  it('leaves older updates without markers untouched', () => {
    expect(splitHeadline('<p>Welcome!</p>')).toEqual({ title: '', description: '', body: '<p>Welcome!</p>' });
    expect(splitHeadline('')).toEqual({ title: '', description: '', body: '' });
    expect(joinHeadline({ title: '', description: '', body: '<p>Welcome!</p>' })).toBe('<p>Welcome!</p>');
  });

  it('trims blank fields away', () => {
    expect(joinHeadline({ title: '  ', description: '\n', body: '<p>b</p>' })).toBe('<p>b</p>');
  });
});
