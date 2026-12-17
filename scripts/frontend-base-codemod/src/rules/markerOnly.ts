/**
 * Rule 8: imports (and `jest.mock`s) of packages a later chunk replaces get a marker and stay in place.
 * `history` and `getPath` from the platform are marked by the platform-imports rule, at each use.
 */
import { type Context, isJestCall, type Path, stringValue } from '../context.ts';
import { MARKER_ONLY_PACKAGES } from '../tables.ts';

function markerFor(source: string | null): string | null {
  if (source === null) {
    return null;
  }
  return MARKER_ONLY_PACKAGES.find(({ pattern }) => pattern.test(source))?.marker ?? null;
}

export function markerOnlyRule(ctx: Context) {
  const { j, root } = ctx;
  root.find(j.ImportDeclaration).forEach((p: Path) => {
    const marker = markerFor(p.node.source.value);
    if (marker) {
      ctx.addMarker('marker-only', p, marker);
    }
  });
  root.find(j.CallExpression).forEach((p: Path) => {
    if (!isJestCall(p.node, ['mock', 'doMock'])) {
      return;
    }
    const marker = markerFor(stringValue(p.node.arguments[0]));
    if (marker) {
      ctx.addMarker('marker-only', p, marker);
    }
  });
}
