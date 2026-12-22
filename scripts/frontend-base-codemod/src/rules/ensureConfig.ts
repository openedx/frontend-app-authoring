/**
 * Rule 3: `ensureConfig([...], '...')` statements are deleted. Any other use gets a marker.
 */
import { type Context, importedLocals, type Path, removeStatement } from '../context.ts';
import { noEquivalentMarker, PLATFORM_PATTERN } from '../tables.ts';

export const isPlatformSource = (source: string) => PLATFORM_PATTERN.test(source);

export function ensureConfigRule(ctx: Context) {
  const { j, root } = ctx;
  for (const local of importedLocals(ctx, isPlatformSource, 'ensureConfig')) {
    root.find(j.CallExpression, { callee: { type: 'Identifier', name: local } }).forEach((p: Path) => {
      if (p.parent.node.type === 'ExpressionStatement') {
        removeStatement(p.parent);
        ctx.changed('ensure-config');
      } else {
        ctx.coveredReferences.add(p.node.callee);
        ctx.addMarker('ensure-config', p, noEquivalentMarker('ensureConfig'));
      }
    });
  }
}
