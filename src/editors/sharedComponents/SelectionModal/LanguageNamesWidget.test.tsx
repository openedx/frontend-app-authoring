import { initializeMocks, render, screen } from '@src/testUtils';

import LanguageNamesWidget from './LanguageNamesWidget';

describe('LanguageNamesWidget', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('says there are no transcripts when there are none', () => {
    render(<LanguageNamesWidget transcripts={[]} />);
    expect(screen.getByText('No transcripts added')).toBeInTheDocument();
  });

  it('lists the names of the transcripts\' languages', () => {
    render(<LanguageNamesWidget transcripts={['en', 'fr']} />);
    expect(screen.getByText('English, French')).toBeInTheDocument();
  });
});
