import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
} from '@src/testUtils';
import type { VideoState } from '@src/editors/containers/VideoEditor/data/videoState';
import { renderWithVideoEditor } from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import LicenseSelector from './LicenseSelector';

const renderSelector = (props: { license: string; level: string; }) => {
  const stateRef = { current: null } as React.MutableRefObject<VideoState | null>;
  renderWithVideoEditor(<LicenseSelector {...props} />, {
    videoState: { licenseType: props.license, licenseDetails: {} },
    stateRef,
  });
  return stateRef;
};

describe('LicenseSelector', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders the license options with the current one selected', () => {
    renderSelector({ license: 'all-rights-reserved', level: 'block' });
    const select = screen.getByRole('combobox') as HTMLSelectElement;
    expect(select.value).toBe('all-rights-reserved');
    expect(screen.getByText('Creative Commons')).toBeInTheDocument();
  });

  it('is disabled, without a delete button, at the course level', () => {
    renderSelector({ license: 'all-rights-reserved', level: 'course' });
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each([
    ['creative-commons', {
      licenseType: 'creative-commons',
      licenseDetails: {
        attribution: true,
        noncommercial: true,
        noDerivatives: true,
        shareAlike: false,
      },
    }],
    ['all-rights-reserved', { licenseType: 'all-rights-reserved', licenseDetails: {} }],
  ])('sets the license when %s is picked', (value, expected) => {
    const stateRef = renderSelector({ license: 'select', level: 'block' });
    fireEvent.change(screen.getByRole('combobox'), { target: { value } });
    expect(stateRef.current).toMatchObject(expected);
  });

  it('goes back to picking a license for any other value', () => {
    const stateRef = renderSelector({ license: 'all-rights-reserved', level: 'block' });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Select' } });
    expect(stateRef.current?.licenseType).toEqual('select');
  });

  it('removes the video license when the delete button is clicked', () => {
    const stateRef = renderSelector({ license: 'all-rights-reserved', level: 'block' });
    fireEvent.click(screen.getByRole('button'));
    expect(stateRef.current).toMatchObject({ licenseType: '', licenseDetails: {} });
  });
});
