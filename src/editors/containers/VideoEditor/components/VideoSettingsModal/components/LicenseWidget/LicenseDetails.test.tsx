import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
} from '@src/testUtils';
import type { VideoState } from '@src/editors/containers/VideoEditor/data/videoState';
import { renderWithVideoEditor } from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import LicenseDetails from './LicenseDetails';

const details = {
  attribution: true,
  noncommercial: false,
  noDerivatives: false,
  shareAlike: false,
};

const renderDetails = (props: { license: string; level: string; }) => {
  const stateRef = { current: null } as React.MutableRefObject<VideoState | null>;
  renderWithVideoEditor(<LicenseDetails details={details} {...props} />, { stateRef });
  return stateRef;
};

describe('LicenseDetails', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('shows nothing at the course level', () => {
    renderDetails({ license: 'creative-commons', level: 'course' });
    expect(screen.queryByText('License Details')).not.toBeInTheDocument();
  });

  it('shows nothing while a license is still to be picked', () => {
    renderDetails({ license: 'select', level: 'block' });
    expect(screen.queryByText('License Details')).not.toBeInTheDocument();
  });

  it('shows the details at the library level', () => {
    renderDetails({ license: 'all-rights-reserved', level: 'library' });
    expect(screen.getByText('License Details')).toBeInTheDocument();
  });

  it('explains all rights reserved', () => {
    renderDetails({ license: 'all-rights-reserved', level: 'block' });
    expect(screen.getByText('You reserve all rights for your work.')).toBeInTheDocument();
  });

  it('shows the creative commons options', () => {
    renderDetails({ license: 'creative-commons', level: 'block' });
    expect(screen.getByRole('checkbox', { name: 'Attribution' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Noncommercial' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Share Alike' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'No Derivatives' })).toBeInTheDocument();
  });

  it('updates the license details when an option changes', () => {
    const stateRef = renderDetails({ license: 'creative-commons', level: 'block' });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Noncommercial' }));
    expect(stateRef.current?.licenseDetails).toEqual({ ...details, noncommercial: true });
  });

  it('turns share alike off when no derivatives is turned on, and the other way around', () => {
    const stateRef = renderDetails({ license: 'creative-commons', level: 'block' });
    fireEvent.click(screen.getByRole('checkbox', { name: 'No Derivatives' }));
    expect(stateRef.current?.licenseDetails).toEqual({ ...details, noDerivatives: true, shareAlike: false });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Share Alike' }));
    expect(stateRef.current?.licenseDetails).toEqual({ ...details, shareAlike: true, noDerivatives: false });
  });
});
