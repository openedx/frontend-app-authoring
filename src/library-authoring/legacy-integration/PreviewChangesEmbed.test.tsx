import { Helmet } from 'react-helmet';
import { getSiteConfig } from '@openedx/frontend-base';

import { mockContentLibrary, mockLibraryBlockMetadata } from '../data/api.mocks';
import {
  fireEvent,
  render,
  screen,
  initializeMocks,
  waitFor,
  within,
} from '@src/testUtils';

import PreviewChangesEmbed from './PreviewChangesEmbed';

mockContentLibrary.applyMock();
mockLibraryBlockMetadata.applyMock();
const usageKey = mockLibraryBlockMetadata.usageKeyWithCollections;

describe('<CompareChangesWidget />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('can compare published (old) and draft (new) versions by default', async () => {
    render(<PreviewChangesEmbed />, {
      path: '/legacy/preview-changes/:usageKey',
      routerProps: { initialEntries: [`/legacy/preview-changes/${usageKey}/?old=13`] },
    });

    // By default we see the new version (the published version):
    const newTab = screen.getByRole('tab', { name: 'New version' });
    expect(newTab).toBeInTheDocument();
    expect(newTab).toHaveClass('active');

    const newTabPanel = screen.getByRole('tabpanel', { name: 'New version' });
    const newIframe = within(newTabPanel).getByTitle('Preview');
    expect(newIframe).toBeVisible();
    expect(newIframe).toHaveAttribute(
      'src',
      `http://localhost:18010/xblocks/v2/${usageKey}/embed/student_view/?version=published`,
    );

    // Now switch to the "old version" tab:
    const oldTab = screen.getByRole('tab', { name: 'Old version' });
    fireEvent.click(oldTab);

    const oldTabPanel = screen.getByRole('tabpanel', { name: 'Old version' });
    expect(oldTabPanel).toBeVisible();
    const oldIframe = within(oldTabPanel).getByTitle('Preview');
    expect(oldIframe).toBeVisible();
    expect(oldIframe).toHaveAttribute(
      'src',
      `http://localhost:18010/xblocks/v2/${usageKey}/embed/student_view/?version=13`,
    );
  });

  it('sets the document title from the block\'s name', async () => {
    render(<PreviewChangesEmbed />, {
      path: '/legacy/preview-changes/:usageKey',
      routerProps: { initialEntries: [`/legacy/preview-changes/${usageKey}/?old=13`] },
    });

    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(
        `Compare Changes | Introduction to Testing 2 | ${getSiteConfig().siteName}`,
      );
    });
  });

  it('has one main landmark around the comparison', () => {
    render(<PreviewChangesEmbed />, {
      path: '/legacy/preview-changes/:usageKey',
      routerProps: { initialEntries: [`/legacy/preview-changes/${usageKey}/?old=13`] },
    });

    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('tab', { name: 'New version' }));
  });
});
