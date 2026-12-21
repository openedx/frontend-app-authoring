/**
 * Picks a Babel parser configuration by file extension, in the shape jscodeshift and recast expect.
 */
import { parse as babelParse, type ParserOptions, type ParserPlugin } from '@babel/parser';

const COMMON_PLUGINS: ParserPlugin[] = [
  'classProperties',
  'classPrivateMethods',
  'classPrivateProperties',
  'decorators-legacy',
  'dynamicImport',
  'exportDefaultFrom',
  'importAttributes',
  'importMeta',
  'nullishCoalescingOperator',
  'numericSeparator',
  'objectRestSpread',
  'optionalCatchBinding',
  'optionalChaining',
];

function optionsFor(filePath: string): ParserOptions {
  let languagePlugins: ParserPlugin[];
  if (filePath.endsWith('.ts')) {
    // No JSX here, so `<Type>value` casts parse.
    languagePlugins = ['typescript'];
  } else if (filePath.endsWith('.tsx')) {
    languagePlugins = ['jsx', 'typescript'];
  } else {
    languagePlugins = ['jsx'];
  }
  return {
    sourceType: 'module',
    allowImportExportEverywhere: true,
    allowReturnOutsideFunction: true,
    startLine: 1,
    tokens: true,
    plugins: [...languagePlugins, ...COMMON_PLUGINS],
  };
}

export function parserFor(filePath: string) {
  const options = optionsFor(filePath);
  return {
    parse(code: string) {
      return babelParse(code, options);
    },
  };
}
