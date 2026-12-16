/**
 * Applies every rule to one file's source.
 */
import jscodeshift from 'jscodeshift';
import { Context, type MarkerRecord, type Options, type RuleName } from './context.ts';
import { parserFor } from './parser.ts';
import { configReadsRule } from './rules/configReads.ts';
import { ensureConfigRule } from './rules/ensureConfig.ts';
import { inAppPathsRule } from './rules/inAppPaths.ts';
import { jestMocksRule } from './rules/jestMocks.ts';
import { markerOnlyRule } from './rules/markerOnly.ts';
import { mergeConfigRule } from './rules/mergeConfig.ts';
import { platformImportsRule } from './rules/platformImports.ts';
import { specifiersRule } from './rules/specifiers.ts';

export interface TransformResult {
  output: string;
  changed: boolean;
  changedRules: RuleName[];
  markers: MarkerRecord[];
}

export function transformSource(source: string, filePath: string, options: Options): TransformResult {
  const j = jscodeshift.withParser(parserFor(filePath));
  const ctx = new Context(j, source, filePath, options);
  const { root } = ctx;

  specifiersRule(ctx);
  markerOnlyRule(ctx);
  jestMocksRule(ctx);
  ensureConfigRule(ctx);
  mergeConfigRule(ctx);
  configReadsRule(ctx);
  inAppPathsRule(ctx);
  platformImportsRule(ctx);

  if (ctx.changedRules.size === 0) {
    return { output: source, changed: false, changedRules: [], markers: [] };
  }
  const output = root.toSource({ quote: 'single', lineTerminator: '\n' });
  // Whatever the rules did, the result must still parse.
  try {
    parserFor(filePath).parse(output);
  } catch (error) {
    throw new Error(`${ctx.relPath}: the transformed source does not parse: ${(error as Error).message}`);
  }
  return {
    output,
    changed: output !== source,
    changedRules: [...ctx.changedRules],
    markers: ctx.markers,
  };
}
