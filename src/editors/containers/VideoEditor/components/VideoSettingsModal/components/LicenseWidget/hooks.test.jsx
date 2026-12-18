import { FormattedMessage } from '@edx/frontend-platform/i18n';
import { LicenseTypes } from '@src/editors/data/constants/licenses';
import * as module from './hooks';
import messages from './messages';

describe('VideoEditorTranscript hooks', () => {
  describe('determineLicense', () => {
    const courseLicenseProps = {
      isLibrary: false,
      licenseType: '',
      licenseDetails: {},
      courseLicenseType: 'sOMEliCENse',
      courseLicenseDetails: {},
    };
    const libraryLicenseProps = {
      isLibrary: true,
      licenseType: 'sOMEliCENse',
      licenseDetails: {},
      courseLicenseType: '',
      courseLicenseDetails: {},
    };
    const blockLicenseProps = {
      isLibrary: false,
      licenseType: 'sOMEliCENse',
      licenseDetails: {},
      courseLicenseType: '',
      courseLicenseDetails: {},
    };
    it('returns expected license, details and level for course set license', () => {
      expect(module.determineLicense(courseLicenseProps)).toEqual({
        license: 'sOMEliCENse',
        details: {},
        level: 'course',
      });
    });
    it('returns expected license, details and level for library set license', () => {
      expect(module.determineLicense(libraryLicenseProps)).toEqual({
        license: 'sOMEliCENse',
        details: {},
        level: 'library',
      });
    });
    it('returns expected license, details and level for block set license', () => {
      expect(module.determineLicense(blockLicenseProps)).toEqual({
        license: 'sOMEliCENse',
        details: {},
        level: 'block',
      });
    });
  });
  describe('determineText', () => {
    it('returns expected level and license description for course level', () => {
      expect(module.determineText({ level: 'course' })).toEqual({
        levelDescription: <FormattedMessage {...messages.courseLevelDescription} />,
        licenseDescription: <FormattedMessage {...messages.courseLicenseDescription} />,
      });
    });
    it('returns expected level and license description for library level', () => {
      expect(module.determineText({ level: 'library' })).toEqual({
        levelDescription: <FormattedMessage {...messages.libraryLevelDescription} />,
        licenseDescription: <FormattedMessage {...messages.libraryLicenseDescription} />,
      });
    });
    it('returns expected level and license description for library level', () => {
      expect(module.determineText({ level: 'default' })).toEqual({
        levelDescription: <FormattedMessage {...messages.defaultLevelDescription} />,
        licenseDescription: <FormattedMessage {...messages.defaultLicenseDescription} />,
      });
    });
  });
  describe('onSelectLicense', () => {
    const updateField = jest.fn();
    beforeEach(() => updateField.mockClear());
    test('it sets all rights reserved', () => {
      module.onSelectLicense({ updateField })('all-rights-reserved');
      expect(updateField).toHaveBeenCalledWith({
        licenseType: LicenseTypes.allRightsReserved,
        licenseDetails: {},
      });
    });
    test('it sets creative commons with its default options', () => {
      module.onSelectLicense({ updateField })('creative-commons');
      expect(updateField).toHaveBeenCalledWith({
        licenseType: LicenseTypes.creativeCommons,
        licenseDetails: {
          attribution: true,
          noncommercial: true,
          noDerivatives: true,
          shareAlike: false,
        },
      });
    });
    test('it goes back to picking a license for anything else', () => {
      module.onSelectLicense({ updateField })('sOMEliCENse');
      expect(updateField).toHaveBeenCalledWith({ licenseType: LicenseTypes.select });
    });
  });
});
