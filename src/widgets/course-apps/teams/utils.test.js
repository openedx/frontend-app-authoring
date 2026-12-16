import { mergeAppConfig } from '@openedx/frontend-base';
import { appId } from '@src/constants';
import { GroupTypes } from '@src/data/constants';
import { isGroupTypeEnabled } from './utils';

describe('teams utils', () => {
  describe('isGroupTypeEnabled', () => {
    test('returns true if the group type is enabled', () => {
      mergeAppConfig(appId, { ENABLE_OPEN_MANAGED_TEAM_TYPE: false });
      expect(isGroupTypeEnabled(GroupTypes.OPEN)).toBe(true);
      expect(isGroupTypeEnabled(GroupTypes.PUBLIC_MANAGED)).toBe(true);
      expect(isGroupTypeEnabled(GroupTypes.PRIVATE_MANAGED)).toBe(true);
    });
    test('returns false if the OPEN_MANAGED group is not enabled', () => {
      mergeAppConfig(appId, { ENABLE_OPEN_MANAGED_TEAM_TYPE: false });
      expect(isGroupTypeEnabled(GroupTypes.OPEN_MANAGED)).toBe(false);
    });

    test('returns true if the OPEN_MANAGED group is enabled', () => {
      mergeAppConfig(appId, { ENABLE_OPEN_MANAGED_TEAM_TYPE: true });
      expect(isGroupTypeEnabled(GroupTypes.OPEN_MANAGED)).toBe(true);
    });

    test('returns false if the group is invalid', () => {
      mergeAppConfig(appId, { ENABLE_OPEN_MANAGED_TEAM_TYPE: true });
      expect(isGroupTypeEnabled('FOO')).toBe(false);
    });

    test('returns false if the group is null', () => {
      mergeAppConfig(appId, { ENABLE_OPEN_MANAGED_TEAM_TYPE: true });
      expect(isGroupTypeEnabled(null)).toBe(false);
    });
  });
});
