/**
 * Rule 2: config reads.
 *
 * `getConfig().KEY`, `getConfig()?.KEY`, `const { KEY } = getConfig()` and `process.env.KEY` become
 * `getSiteConfig().<field>` for site config keys and `getAuthoringConfig().KEY` for app config keys. Route-role keys
 * are read from the app config with a marker; `PUBLIC_PATH`, dropped and assigned keys get a marker only.
 */
import { type Context, importedLocals, isReference, type Node, type Path } from '../context.ts';
import {
  AUTHORING_CONFIG_GETTER,
  AUTHORING_CONFIG_SOURCE,
  classifyKey,
  droppedKeyMarker,
  PUBLIC_PATH_MARKER,
  SITE_CONFIG_GETTER,
  unknownKeyMarker,
} from '../tables.ts';
import { isPlatformSource } from './ensureConfig.ts';

export const GET_CONFIG_OBJECT_MARKER =
  'getConfig() object used directly: read each key with getSiteConfig() or getAuthoringConfig()';
export const GET_CONFIG_MOCK_MARKER =
  'do not mock getConfig: set values with mergeSiteConfig() or mergeAppConfig(appId, ...)';
export const processEnvAssignedMarker = (key: string) =>
  `process.env.${key} is gone: set it with mergeSiteConfig() or mergeAppConfig(appId, ...)`;

type Target = { getter: string; property: string; marker?: string; } | { marker: string; };

/** Where a read of `key` goes. */
function targetFor(ctx: Context, key: string): Target {
  const keyClass = classifyKey(key);
  switch (keyClass.kind) {
    case 'site':
      return { getter: ctx.requestFrontendBase(SITE_CONFIG_GETTER), property: keyClass.field };
    case 'app':
      return { getter: authoringGetter(ctx), property: key };
    case 'role':
      return { getter: authoringGetter(ctx), property: key, marker: keyClass.marker };
    case 'publicPath':
      return { marker: PUBLIC_PATH_MARKER };
    case 'dropped':
      return { marker: droppedKeyMarker(key) };
    default:
      return { getter: authoringGetter(ctx), property: key, marker: unknownKeyMarker(key) };
  }
}

function authoringGetter(ctx: Context): string {
  return ctx.requestImport(AUTHORING_CONFIG_SOURCE, AUTHORING_CONFIG_GETTER, 'getAuthoringAppConfig');
}

function memberKey(member: Node): string | null {
  if (!member.computed && member.property.type === 'Identifier') {
    return member.property.name;
  }
  if (member.computed && (member.property.type === 'StringLiteral' || member.property.type === 'Literal')) {
    return typeof member.property.value === 'string' ? member.property.value : null;
  }
  return null;
}

/** Whether the expression at `p` is written to rather than read. */
function isWrite(p: Path): boolean {
  const parent = p.parent.node;
  return (parent.type === 'AssignmentExpression' && parent.left === p.node)
    || parent.type === 'UpdateExpression'
    || (parent.type === 'UnaryExpression' && parent.operator === 'delete');
}

function isMember(node: Node): boolean {
  return node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression';
}

function rewriteGetConfigCalls(ctx: Context, local: string) {
  const { j, root } = ctx;
  root.find(j.CallExpression, { callee: { type: 'Identifier', name: local } }).forEach((p: Path) => {
    const call = p.node;
    if (ctx.coveredReferences.has(call.callee)) {
      return;
    }
    const parentPath = p.parent;
    const parent = parentPath.node;
    const mark = (text: string, at: Path = p) => {
      ctx.coveredReferences.add(call.callee);
      ctx.addMarker('config-reads', at, text);
    };
    if (call.arguments.length > 0) {
      mark(GET_CONFIG_OBJECT_MARKER);
      return;
    }

    if (isMember(parent) && parent.object === call) {
      const key = memberKey(parent);
      if (key === null || isWrite(parentPath)) {
        mark(GET_CONFIG_OBJECT_MARKER);
        return;
      }
      const target = targetFor(ctx, key);
      if (!('getter' in target)) {
        mark(target.marker);
        return;
      }
      call.callee = j.identifier(target.getter);
      parent.property = j.identifier(target.property);
      parent.computed = false;
      ctx.changed('config-reads');
      if (target.marker) {
        ctx.addMarker('config-reads', parentPath, target.marker);
      }
      return;
    }

    if (parent.type === 'VariableDeclarator' && parent.init === call && parent.id.type === 'ObjectPattern') {
      rewriteDestructuring(ctx, p, parent.id, mark);
      return;
    }

    mark(GET_CONFIG_OBJECT_MARKER);
  });

  // `getConfig` itself used as a value: mocked, spied on or passed around.
  root.find(j.Identifier, { name: local }).forEach((p: Path) => {
    const parent = p.parent.node;
    if (
      !isReference(p) || (parent.type === 'CallExpression' && parent.callee === p.node)
      || ctx.coveredReferences.has(p.node)
    ) {
      return;
    }
    const mocked = (isMember(parent) && parent.object === p.node)
      || (parent.type === 'CallExpression' && parent.callee.type === 'MemberExpression'
        && parent.callee.object.name === 'jest');
    ctx.coveredReferences.add(p.node);
    ctx.addMarker('config-reads', p, mocked ? GET_CONFIG_MOCK_MARKER : GET_CONFIG_OBJECT_MARKER);
  });
}

function rewriteDestructuring(ctx: Context, callPath: Path, pattern: Node, mark: (text: string) => void) {
  const { j } = ctx;
  const targets: { property: Node; target: Target; }[] = [];
  for (const property of pattern.properties) {
    if (property.type !== 'ObjectProperty' && property.type !== 'Property') {
      mark(GET_CONFIG_OBJECT_MARKER);
      return;
    }
    const key = property.computed ? null : property.key.type === 'Identifier' ? property.key.name : null;
    if (key === null) {
      mark(GET_CONFIG_OBJECT_MARKER);
      return;
    }
    targets.push({ property, target: targetFor(ctx, key) });
  }
  const getters = new Set(targets.map(({ target }) => ('getter' in target ? target.getter : null)));
  if (getters.size !== 1 || getters.has(null)) {
    mark(GET_CONFIG_OBJECT_MARKER);
    return;
  }
  for (const { property, target } of targets) {
    if (!('getter' in target)) {
      continue;
    }
    if (property.key.name !== target.property) {
      if (property.shorthand) {
        property.shorthand = false;
        property.value = property.value.type === 'AssignmentPattern'
          ? property.value
          : j.identifier(property.key.name);
      }
      property.key = j.identifier(target.property);
    }
    if (target.marker) {
      ctx.addMarker('config-reads', callPath, target.marker);
    }
  }
  callPath.node.callee = j.identifier([...getters][0] as string);
  ctx.changed('config-reads');
}

function rewriteProcessEnv(ctx: Context) {
  const { j, root } = ctx;
  root.find(j.MemberExpression, {
    object: { type: 'MemberExpression', object: { name: 'process' }, property: { name: 'env' } },
  }).forEach((p: Path) => {
    const key = memberKey(p.node);
    if (key === null || key === 'NODE_ENV') {
      return;
    }
    if (isWrite(p)) {
      ctx.addMarker('config-reads', p, processEnvAssignedMarker(key));
      return;
    }
    const target = targetFor(ctx, key);
    if (!('getter' in target)) {
      ctx.addMarker('config-reads', p, target.marker);
      return;
    }
    const replacement = j.memberExpression(
      j.callExpression(j.identifier(target.getter), []),
      j.identifier(target.property),
    );
    const [newPath] = p.replace(replacement) as Path[];
    ctx.changed('config-reads');
    if (target.marker) {
      ctx.addMarker('config-reads', newPath ?? p, target.marker);
    }
  });
}

export function configReadsRule(ctx: Context) {
  for (const local of importedLocals(ctx, isPlatformSource, 'getConfig')) {
    rewriteGetConfigCalls(ctx, local);
  }
  rewriteProcessEnv(ctx);
  // `useContext(AppContext).config...` and other AppContext uses are marked by the platform-imports rule.
}
