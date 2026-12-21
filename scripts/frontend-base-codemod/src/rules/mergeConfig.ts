/**
 * Rule 4: in tests, `mergeConfig({...})` and `setConfig({ ...getConfig(), ... })` are split by key into
 * `mergeSiteConfig({ <camelCase fields> })` and `mergeAppConfig(appId, { ... })`, when every key is in the tables.
 * Anything else gets a marker.
 */
import { type Context, importedLocals, type Node, type Path, stringValue } from '../context.ts';
import {
  APP_ID_NAME,
  APP_ID_SOURCE,
  classifyKey,
  MERGE_APP_CONFIG,
  MERGE_SITE_CONFIG,
  noEquivalentMarker,
} from '../tables.ts';
import { isPlatformSource } from './ensureConfig.ts';

export const outsideTablesMarker = (fn: string, keys: string[]) =>
  `${fn}() sets ${
    keys.join(', ')
  }, outside the config tables: port it by hand to mergeSiteConfig() or mergeAppConfig(appId, ...)`;
export const NOT_A_LITERAL_MARKER = (fn: string) =>
  `${fn}() with a computed config object: port it by hand to mergeSiteConfig() or mergeAppConfig(appId, ...)`;
export const OUTSIDE_TESTS_MARKER = (fn: string) =>
  `${fn}() outside a test: frontend-base config is set by the site, not by the app`;
export const BOTH_IN_EXPRESSION_MARKER = (fn: string) =>
  `${fn}() sets both site and app config keys inside an expression: split it by hand`;
export const NOTHING_SET_MARKER = (fn: string) => `${fn}() changes nothing here: delete it`;

function keyName(property: Node): string | null {
  if (property.computed) {
    return null;
  }
  if (property.key.type === 'Identifier') {
    return property.key.name;
  }
  return stringValue(property.key);
}

function isGetConfigCall(node: Node, getConfigLocals: string[]): boolean {
  return node.type === 'CallExpression' && node.callee.type === 'Identifier'
    && getConfigLocals.includes(node.callee.name) && node.arguments.length === 0;
}

interface Split {
  /** Property source texts for `mergeSiteConfig()`, already renamed to the site config fields. */
  site: string[];
  /** Property source texts for `mergeAppConfig()`. */
  app: string[];
  markers: string[];
}

function split(ctx: Context, fn: string, object: Node, getConfigLocals: string[]): Split | { marker: string; } {
  const result: Split = { site: [], app: [], markers: [] };
  const outside: string[] = [];
  for (const property of object.properties) {
    if (
      property.type === 'SpreadElement' && fn === 'setConfig' && isGetConfigCall(property.argument, getConfigLocals)
    ) {
      continue;
    }
    if (property.type !== 'ObjectProperty' && property.type !== 'Property') {
      return { marker: NOT_A_LITERAL_MARKER(fn) };
    }
    const key = keyName(property);
    if (key === null) {
      return { marker: NOT_A_LITERAL_MARKER(fn) };
    }
    const keyClass = classifyKey(key);
    switch (keyClass.kind) {
      case 'site':
        result.site.push(`${keyClass.field}: ${ctx.source.slice(property.value.start, property.value.end)}`);
        break;
      case 'app':
        result.app.push(ctx.sourceOf(property));
        break;
      case 'role':
        result.app.push(ctx.sourceOf(property));
        result.markers.push(keyClass.marker);
        break;
      default:
        outside.push(key);
    }
  }
  if (outside.length > 0) {
    return { marker: outsideTablesMarker(fn, outside) };
  }
  return result;
}

/** An object literal's text, on one line if the original was. */
function objectText(properties: string[], singleLine: boolean): string {
  return singleLine ? `{ ${properties.join(', ')} }` : `{\n${properties.map((text) => `  ${text},`).join('\n')}\n}`;
}

export function mergeConfigRule(ctx: Context) {
  const { j, root } = ctx;
  const getConfigLocals = importedLocals(ctx, isPlatformSource, 'getConfig');
  const handle = (fn: 'mergeConfig' | 'setConfig') => {
    for (const local of importedLocals(ctx, isPlatformSource, fn)) {
      root.find(j.CallExpression, { callee: { type: 'Identifier', name: local } }).forEach((p: Path) => {
        const { node } = p;
        const mark = (text: string) => {
          ctx.coveredReferences.add(node.callee);
          // A `...getConfig()` inside the call is part of what this marker is about.
          for (const property of node.arguments[0]?.properties ?? []) {
            if (property.type === 'SpreadElement' && isGetConfigCall(property.argument, getConfigLocals)) {
              ctx.coveredReferences.add(property.argument.callee);
            }
          }
          ctx.addMarker('merge-config', p, text);
        };
        if (!ctx.isTest) {
          mark(OUTSIDE_TESTS_MARKER(fn));
          return;
        }
        const object = node.arguments[0];
        if (!object || object.type !== 'ObjectExpression') {
          mark(fn === 'setConfig' ? noEquivalentMarker('setConfig') : NOT_A_LITERAL_MARKER(fn));
          return;
        }
        // setConfig() replaces the whole config, so it only splits when it spreads the current one first.
        const spreadsCurrent = object.properties[0]?.type === 'SpreadElement'
          && isGetConfigCall(object.properties[0].argument, getConfigLocals);
        if (fn === 'setConfig' && !spreadsCurrent) {
          mark(noEquivalentMarker('setConfig'));
          return;
        }
        const result = split(ctx, fn, object, getConfigLocals);
        if ('marker' in result) {
          mark(result.marker);
          return;
        }
        const singleLine = object.loc.start.line === object.loc.end.line;
        const calls: string[] = [];
        if (result.site.length > 0) {
          calls.push(`${ctx.requestFrontendBase(MERGE_SITE_CONFIG)}(${objectText(result.site, singleLine)})`);
        }
        if (result.app.length > 0) {
          const appId = ctx.requestImport(APP_ID_SOURCE, APP_ID_NAME, 'authoringAppId');
          calls.push(`${ctx.requestFrontendBase(MERGE_APP_CONFIG)}(${appId}, ${objectText(result.app, singleLine)})`);
        }
        if (calls.length === 0) {
          mark(NOTHING_SET_MARKER(fn));
          return;
        }
        const statement = p.parent;
        let anchor: Path;
        if (statement.node.type === 'ExpressionStatement') {
          const [first, ...rest] = ctx.parseStatements(calls.map((call) => `${call};`).join('\n'));
          first.comments = statement.node.comments;
          [anchor] = statement.replace(first, ...rest);
        } else if (calls.length === 1) {
          [anchor] = p.replace(ctx.parseStatements(`${calls[0]};`)[0].expression);
        } else {
          mark(BOTH_IN_EXPRESSION_MARKER(fn));
          return;
        }
        for (const text of result.markers) {
          ctx.addMarker('merge-config', anchor, text);
        }
        ctx.changed('merge-config');
      });
    }
  };
  handle('setConfig');
  handle('mergeConfig');
}
