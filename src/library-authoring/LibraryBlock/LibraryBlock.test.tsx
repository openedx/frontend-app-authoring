import { mergeSiteConfig } from '@openedx/frontend-base';

import { initializeMocks, render, screen } from '@src/testUtils';
import { IframeProvider } from '@src/generic/hooks/context/iFrameContext';
import { LibraryBlock } from '.';

const usageKey = 'lb:Org:Lib:html:block-1';
const minHeight = '70vh';

const renderBlock = (props = {}) =>
  render(
    <IframeProvider>
      <LibraryBlock usageKey={usageKey} minHeight={minHeight} {...props} />
    </IframeProvider>,
  );

describe('LibraryBlock', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('gives the frame the requested minimum height and does not stretch it', async () => {
    renderBlock();

    const iframe = await screen.findByTestId('block-preview');
    expect(iframe.style.minHeight).toBe(minHeight);
    expect(iframe.style.flex).toBe('');
  });

  it('stretches the frame to its container when asked to', async () => {
    renderBlock({ fillContainer: true });

    const iframe = await screen.findByTestId('block-preview');
    expect(iframe.style.flex).toBe('1 1 auto');
    expect(iframe.style.height).toBe('auto');
    expect(iframe.style.minHeight).toBe('0');
  });

  describe('with base URLs that have a path and a trailing slash', () => {
    beforeEach(() => {
      mergeSiteConfig({
        cmsBaseUrl: 'https://cms.example.com/studio/',
        lmsBaseUrl: 'https://lms.example.com/learn/',
      });
    });

    it('frames a library block from the CMS', async () => {
      renderBlock({ version: 'published', showTitle: true });

      expect(await screen.findByTestId('block-preview')).toHaveAttribute(
        'src',
        `https://cms.example.com/studio/xblocks/v2/${usageKey}/embed/student_view/?version=published&show_title=true`,
      );
    });

    it('frames a course block from the LMS', async () => {
      const courseUsageKey = 'block-v1:Org+Course+Run+type@html+block@block-1';
      render(
        <IframeProvider>
          <LibraryBlock usageKey={courseUsageKey} />
        </IframeProvider>,
      );

      expect(await screen.findByTestId('block-preview')).toHaveAttribute(
        'src',
        'https://lms.example.com/learn/xblock/block-v1:Org+Course+Run+branch@draft-branch+type@html+block@block-1'
          + '?disable_staff_debug_info=True',
      );
    });
  });
});
