import { mergeAppConfig, setActiveRouteRoles } from '@openedx/frontend-base';
import { appId, authoringCourseRole, authoringEditorRole, authoringRole } from '@src/constants';
import provides from '@src/provides';
import { addTestApp } from '@src/testUtils';
import pluginConfig from './pluginConfig';

const baseProps = { placeholder: '', enableImageUpload: true };

const externalPlugins = {
  a11ychecker: 'https://cdn.example.com/a11ychecker/plugin.min.js',
  powerpaste: 'https://cdn.example.com/powerpaste/plugin.min.js',
};

describe('pluginConfig', () => {
  afterEach(() => {
    mergeAppConfig(appId, { TINYMCE_EXTERNAL_PLUGINS: {}, TINYMCE_PLUGIN_OPTIONS: {} });
  });

  test('does not load any external plugins by default', () => {
    const { plugins, toolbar, config } = pluginConfig({ ...baseProps, editorType: 'text' });
    expect(config.external_plugins).toEqual({});
    expect(plugins).not.toContain('a11ychecker');
    expect(toolbar).not.toContain('a11ycheck');
    expect(config).not.toHaveProperty('powerpaste_word_import');
  });

  test('loads operator-configured premium plugins', () => {
    mergeAppConfig(appId, {
      TINYMCE_EXTERNAL_PLUGINS: externalPlugins,
      TINYMCE_PLUGIN_OPTIONS: { powerpaste_word_import: 'clean', a11ychecker_level: 'aaa' },
    });
    const { plugins, toolbar, quickbarsSelectionToolbar, config } = pluginConfig({ ...baseProps, editorType: 'text' });
    expect(config.external_plugins).toEqual(externalPlugins);
    expect(plugins.split(' ')).toEqual(expect.arrayContaining(['a11ychecker', 'powerpaste']));
    expect(toolbar).toContain('a11ycheck');
    expect(quickbarsSelectionToolbar).toBe(false);
    expect(config.powerpaste_allow_local_images).toBe(true);
    expect(config.powerpaste_word_import).toBe('clean'); // operator override wins over the default
    expect(config).toHaveProperty('a11ychecker_level', 'aaa');
  });

  test('adds the accessibility checker button to the expandable editor quickbar', () => {
    mergeAppConfig(appId, { TINYMCE_EXTERNAL_PLUGINS: { a11ychecker: externalPlugins.a11ychecker } });
    const { toolbar, quickbarsSelectionToolbar, config } = pluginConfig({ ...baseProps, editorType: 'expandable' });
    expect(toolbar).toBe(false);
    expect(quickbarsSelectionToolbar).toContain('a11ycheck');
    expect(config).not.toHaveProperty('powerpaste_word_import');
  });

  describe('the toolbar\'s sticky offset', () => {
    beforeEach(() => {
      // Authoring's chromeless routes, as the app declares them.
      addTestApp({ provides });
    });

    afterEach(() => {
      setActiveRouteRoles([]);
    });

    test('is 0 on a page with the site\'s header, which scrolls away', () => {
      setActiveRouteRoles([authoringRole, authoringCourseRole]);
      expect(pluginConfig({ ...baseProps, editorType: 'text' }).config.toolbar_sticky_offset).toBe(0);
    });

    test('leaves room for the editor\'s own title bar on a full-page editor, which has no site header', () => {
      setActiveRouteRoles([authoringRole, authoringCourseRole, authoringEditorRole]);
      expect(pluginConfig({ ...baseProps, editorType: 'text' }).config.toolbar_sticky_offset).toBe(76);
    });
  });
});
