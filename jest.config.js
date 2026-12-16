const { createConfig } = require('@openedx/frontend-base/tools');

module.exports = createConfig('test', {
  testEnvironment: '<rootDir>/jsdom-environment-with-node-fetch.mjs',
  setupFiles: [
    '<rootDir>/src/setupTestEnv.js',
  ],
  setupFilesAfterEnv: [
    'jest-expect-message',
    '<rootDir>/src/setupTest.js',
  ],
  // Agent worktrees are checked out under `.claude/worktrees/` inside the checkout: never crawl them. Anchored to
  // `<rootDir>`, so that a worktree's own run (whose path contains `/.claude/`) still sees its files.
  modulePathIgnorePatterns: [
    '<rootDir>/.claude/',
  ],
  testPathIgnorePatterns: [
    '<rootDir>/.claude/',
  ],
  coveragePathIgnorePatterns: [
    'src/setupTest.js',
    'src/setupTestEnv.js',
    'src/i18n',
    'src/__mocks__',
  ],
  moduleNameMapper: {
    // Asset mocks come before the aliases, so that an aliased asset import is mocked too.
    '\\.svg$': '<rootDir>/src/__mocks__/svg.js',
    '\\.(jpg|jpeg|png|gif|eot|otf|webp|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga)$': '<rootDir>/src/__mocks__/file.js',
    '^lodash-es$': 'lodash',
    // This alias is for any code in the src directory that wants to avoid '../../' style relative imports:
    '^@src/(.*)$': '<rootDir>/src/$1',
  },
});
