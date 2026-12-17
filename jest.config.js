const { createConfig } = require('@openedx/frontend-build');

const mergedConfig = createConfig('jest', {
  setupFilesAfterEnv: [
    'jest-expect-message',
    '<rootDir>/src/setupTest.js',
  ],
  coveragePathIgnorePatterns: [
    'src/setupTest.js',
    'src/i18n',
  ],
  moduleNameMapper: {
    '^lodash-es$': 'lodash',
    // This alias is for any code in the src directory that wants to avoid '../../' style relative imports:
    '^@src/(.*)$': '<rootDir>/src/$1',
    // This alias is used for plugins in the plugins/ folder only.
    '^CourseAuthoring/(.*)$': '<rootDir>/src/$1',
  },
  modulePathIgnorePatterns: [],
});

// The search clients are published as ES modules only, so Jest has to transform them too. Replaced rather than
// merged: `createConfig` appends to the default pattern, which would still skip them.
const searchClientModules = '@meilisearch/instant-meilisearch|meilisearch';
mergedConfig.transformIgnorePatterns = [`/node_modules/(?!(@(open)?edx|${searchClientModules})/)`];
// They also use private class methods, which the frontend-build Babel config does not transform.
mergedConfig.transform = {
  [`/node_modules/(${searchClientModules})/.+\\.js$`]: [
    'babel-jest',
    {
      configFile: require.resolve('@openedx/frontend-build/config/babel.config.js'),
      plugins: ['@babel/plugin-transform-private-methods'],
    },
  ],
  ...mergedConfig.transform,
};

// Override ts-jest config: When transforming .ts files to .js for test purposes,
// don't report TypeScript errors for files in `node_modules/` (or any non-test files).
// Without this, we were seeing TypeScript errors from
//   node_modules/@edx/frontend-component-header/dist/studio-header/StudioHeader.tsx
// cause the tests to fail, because they are included in `transformIgnorePatterns`.
// -> If you can delete the following lines and the tests still pass, then feel free
//    to remove this whole override. It's only necessary now while StudioHeader has some
//    typing issues.
mergedConfig.transform['^.+\\.[tj]sx?$'] = [
  'ts-jest',
  {
    diagnostics: {
      exclude: ['!**/*.test.*'],
    },
  },
];

module.exports = mergedConfig;
