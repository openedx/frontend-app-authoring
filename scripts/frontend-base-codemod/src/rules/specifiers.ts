/**
 * Rules 6, 7 and 9: module specifiers.
 *
 * - `CourseAuthoring/...` becomes `@src/...` (rule 6).
 * - `@src/plugin-slots/...` and relative paths into `src/plugin-slots/` point at `slots/`, once that rename happened
 *   (rule 7).
 * - `@src/...` or `CourseAuthoring/...` inside a dynamic `import()` gets a marker: it must be a relative path there
 *   (rule 9).
 */
import path from 'node:path';
import { type Context, isJestCall, type Node, type Path, stringValue } from '../context.ts';

const MODULE_CALLS = [
  'mock',
  'unmock',
  'doMock',
  'dontMock',
  'setMock',
  'requireActual',
  'requireMock',
  'createMockFromModule',
];

export const DYNAMIC_IMPORT_MARKER = 'use a relative path inside import(): tsc-alias does not rewrite @src there';

function rewriteCourseAuthoring(spec: string): string {
  return spec.startsWith('CourseAuthoring/') ? `@src/${spec.slice('CourseAuthoring/'.length)}` : spec;
}

function rewritePluginSlots(ctx: Context, spec: string): string {
  if (spec === '@src/plugin-slots' || spec.startsWith('@src/plugin-slots/')) {
    return `@src/slots${spec.slice('@src/plugin-slots'.length)}`;
  }
  if (!spec.startsWith('.')) {
    return spec;
  }
  const pluginSlotsDir = path.join(ctx.options.repoRoot, 'src', 'plugin-slots');
  const resolved = path.resolve(path.dirname(ctx.filePath), spec);
  if (resolved !== pluginSlotsDir && !resolved.startsWith(pluginSlotsDir + path.sep)) {
    return spec;
  }
  // The file itself may live in (what was) plugin-slots: only paths that climb out of it and back in change.
  const target = path.join(ctx.options.repoRoot, 'src', 'slots', path.relative(pluginSlotsDir, resolved));
  let relative = path.relative(path.dirname(ctx.filePath), target).split(path.sep).join('/');
  if (!relative.startsWith('.')) {
    relative = `./${relative}`;
  }
  return relative;
}

function rewriteLiteral(ctx: Context, literal: Node) {
  const original = stringValue(literal);
  if (original === null || literal.type === 'TemplateLiteral') {
    return;
  }
  let spec = original;
  const aliased = rewriteCourseAuthoring(spec);
  if (aliased !== spec) {
    ctx.changed('course-authoring-alias');
    spec = aliased;
  }
  if (ctx.options.slotsRenamed) {
    const renamed = rewritePluginSlots(ctx, spec);
    if (renamed !== spec) {
      ctx.changed('plugin-slots');
      spec = renamed;
    }
  }
  if (spec !== original) {
    literal.value = spec;
    if (literal.extra) {
      delete literal.extra;
    }
  }
}

function isDynamicImport(node: Node): boolean {
  return node.type === 'ImportExpression' || (node.type === 'CallExpression' && node.callee.type === 'Import');
}

export function specifiersRule(ctx: Context) {
  const { j, root } = ctx;

  root.find(j.ImportDeclaration).forEach((p: Path) => rewriteLiteral(ctx, p.node.source));
  root.find(j.ExportNamedDeclaration).forEach((p: Path) => {
    if (p.node.source) {
      rewriteLiteral(ctx, p.node.source);
    }
  });
  root.find(j.ExportAllDeclaration).forEach((p: Path) => rewriteLiteral(ctx, p.node.source));

  root.find(j.CallExpression).forEach((p: Path) => {
    const { node } = p;
    const isRequire = node.callee.type === 'Identifier' && node.callee.name === 'require';
    if ((isRequire || isJestCall(node, MODULE_CALLS)) && node.arguments.length > 0) {
      rewriteLiteral(ctx, node.arguments[0]);
    }
  });

  const markDynamic = (p: Path) => {
    const { node } = p;
    if (!isDynamicImport(node)) {
      return;
    }
    const argument = node.type === 'ImportExpression' ? node.source : node.arguments[0];
    let head: string | null = stringValue(argument);
    if (head === null && argument?.type === 'TemplateLiteral') {
      head = argument.quasis[0].value.cooked;
    }
    if (head !== null && (head.startsWith('@src/') || head.startsWith('CourseAuthoring/'))) {
      ctx.addMarker('dynamic-imports', p, DYNAMIC_IMPORT_MARKER);
    }
  };
  root.find(j.CallExpression).forEach(markDynamic);
  root.find(j.Node, { type: 'ImportExpression' }).forEach(markDynamic);
}
