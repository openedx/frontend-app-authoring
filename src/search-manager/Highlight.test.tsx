import { render } from '@testing-library/react';

import { HIGHLIGHT_POST_TAG as POST, HIGHLIGHT_PRE_TAG as PRE } from './core/highlight';
import Highlight from './Highlight';

describe('<Highlight />', () => {
  it('wraps the matching terms in <mark> and keeps the rest as plain text', () => {
    const { container } = render(<Highlight text={`Intro to ${PRE}circuit${POST}s and ${PRE}power${POST}`} />);
    expect(container.innerHTML).toBe('<span>Intro to <mark>circuit</mark>s and <mark>power</mark></span>');
  });

  it('renders a text without matches as it is', () => {
    const { container } = render(<Highlight text="Intro to circuits" />);
    expect(container.innerHTML).toBe('<span>Intro to circuits</span>');
  });
});
