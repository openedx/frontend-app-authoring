/**
 * Rule 1: platform imports become one merged `import { ... } from '@openedx/frontend-base'` per file.
 *
 * Runs last: it also adds the names and modules the other rules asked for, and the import of any name the codemod
 * writes (`RESTORABLE_IMPORTS`) that the file reads without binding it. Names with no frontend-base counterpart stay
 * in what is left of the platform import when the file still uses them, with a marker at each use; unused ones are
 * dropped.
 */
import {
  type Context,
  findReferences,
  isNameTaken,
  MARKER_TAG,
  type Node,
  type Path,
  unboundNames,
} from '../context.ts';
import {
  FRONTEND_BASE,
  mapPlatformName,
  noEquivalentMarker,
  PLATFORM_PATTERN,
  RESTORABLE_IMPORTS,
} from '../tables.ts';

export const NAMESPACE_MARKER =
  'default or namespace import of @edx/frontend-platform: import the named exports from @openedx/frontend-base';
export const UNKNOWN_NAME_MARKER = (name: string, source: string) =>
  `${name} is not a known export of ${source}: find its frontend-base counterpart`;

interface Wanted {
  imported: string;
  local: string;
  isType: boolean;
}

function specifierIsType(declaration: Node, specifier: Node): boolean {
  return declaration.importKind === 'type' || specifier.importKind === 'type';
}

/**
 * An import declaration, written out and parsed: recast then prints it as written, where a built node gets blank
 * lines around it whenever recast decides to wrap it.
 */
function importDeclaration(ctx: Context, source: string, wanted: Wanted[]): Node {
  const allTypes = wanted.every((want) => want.isType);
  const specifiers = wanted.map((want) => {
    const prefix = want.isType && !allTypes ? 'type ' : '';
    return want.local === want.imported ? `${prefix}${want.imported}` : `${prefix}${want.imported} as ${want.local}`;
  });
  return ctx.parseStatements(`import ${allTypes ? 'type ' : ''}{ ${specifiers.join(', ')} } from '${source}';`)[0];
}

/** Puts the wanted names into one frontend-base import, creating it where `anchorIndex` says if there is none. */
function mergeIntoFrontendBaseImport(ctx: Context, wanted: Wanted[], anchorIndex: number, comments: Node[]) {
  const { root } = ctx;
  const body: Node[] = root.get().node.program.body;
  // A default or namespace import of frontend-base is left alone, next to a separate named import.
  const declaration: Node = body.find((node) =>
    node.type === 'ImportDeclaration' && node.source.value === FRONTEND_BASE
    && (node.specifiers ?? []).every((specifier: Node) => specifier.type === 'ImportSpecifier')
  );
  const existing: Wanted[] = (declaration?.specifiers ?? []).map((specifier: Node) => ({
    imported: specifier.imported.name,
    local: specifier.local.name,
    isType: specifierIsType(declaration, specifier),
  }));
  const isNew = !declaration;
  const merged: Wanted[] = [...existing];
  let added = false;
  for (const want of wanted) {
    const same = merged.find((other) => other.imported === want.imported && other.local === want.local);
    if (same) {
      if (same.isType && !want.isType) {
        same.isType = false;
        added = true;
      }
      continue;
    }
    merged.push(want);
    added = true;
  }
  if (!added && !isNew) {
    return;
  }
  const newDeclaration = importDeclaration(ctx, FRONTEND_BASE, merged);
  if (declaration) {
    newDeclaration.comments = declaration.comments;
    body[body.indexOf(declaration)] = newDeclaration;
  } else {
    newDeclaration.comments = comments.length > 0 ? comments : undefined;
    body.splice(anchorIndex, 0, newDeclaration);
  }
  ctx.changed('platform-imports');
}

/** Adds `import { imported as local } from 'source'` unless it is there already. Returns whether it added it. */
function ensureImport(ctx: Context, source: string, imported: string, local: string): boolean {
  const { j, root } = ctx;
  const body: Node[] = root.get().node.program.body;
  const declaration = body.find((node) =>
    node.type === 'ImportDeclaration' && node.source.value === source && node.importKind !== 'type'
    && (node.specifiers ?? []).every((specifier: Node) => specifier.type === 'ImportSpecifier')
  );
  if (declaration) {
    const present = declaration.specifiers.some((specifier: Node) =>
      specifier.imported.name === imported && specifier.local.name === local
    );
    if (!present) {
      declaration.specifiers.push(j.importSpecifier(j.identifier(imported), j.identifier(local)));
    }
    return !present;
  }
  body.splice(newImportIndex(body), 0, importDeclaration(ctx, source, [{ imported, local, isType: false }]));
  return true;
}

/**
 * Where a new import goes when there is nothing to replace: just before the last import. (After it, recast would
 * carry the blank line that ends the import block over to the new import's other side.)
 */
function newImportIndex(body: Node[]): number {
  let index = 0;
  body.forEach((node, i) => {
    if (node.type === 'ImportDeclaration') {
      index = i;
    }
  });
  return index;
}

/** Renames every reference to `from` as `to`. */
function renameReferences(ctx: Context, from: string, to: string) {
  for (const p of findReferences(ctx, from)) {
    const parent = p.parent.node;
    if ((parent.type === 'ObjectProperty' || parent.type === 'Property') && parent.shorthand) {
      parent.shorthand = false;
      parent.key = ctx.j.identifier(from);
    }
    p.node.name = to;
  }
}

export function platformImportsRule(ctx: Context) {
  const { j, root } = ctx;
  const body: Node[] = root.get().node.program.body;
  const wanted: Wanted[] = [];
  const renames: [string, string][] = [];
  const removedComments: Node[] = [];
  let anchorIndex = -1;

  const declarations = body.filter((node) =>
    node.type === 'ImportDeclaration' && PLATFORM_PATTERN.test(node.source.value)
  );
  for (const declaration of declarations) {
    const subpath = PLATFORM_PATTERN.exec(declaration.source.value)?.[1] ?? '';
    const residual: Node[] = [];
    const specifiers: Node[] = declaration.specifiers ?? [];
    for (const specifier of specifiers) {
      if (specifier.type !== 'ImportSpecifier') {
        residual.push(specifier);
        continue;
      }
      const name = specifier.imported.name;
      const local = specifier.local.name;
      const mapping = mapPlatformName(subpath, name);
      if (!mapping.known || mapping.target === null) {
        residual.push(specifier);
        continue;
      }
      const target = mapping.target;
      let newLocal = local;
      if (local === name && target !== name) {
        if (isNameTaken(ctx, target)) {
          newLocal = local;
        } else {
          newLocal = target;
          renames.push([local, target]);
        }
      }
      wanted.push({ imported: target, local: newLocal, isType: specifierIsType(declaration, specifier) });
    }

    // Drop leftover names nothing uses any more; mark each remaining use of the others.
    const kept = residual.filter((specifier) => {
      if (specifier.type === 'ImportSpecifier') {
        const name = specifier.imported.name;
        const references = findReferences(ctx, specifier.local.name);
        if (references.length === 0) {
          return false;
        }
        const mapping = mapPlatformName(subpath, name);
        const text = mapping.known ? noEquivalentMarker(name) : UNKNOWN_NAME_MARKER(name, declaration.source.value);
        const rule = name === 'history' || name === 'getPath' ? 'marker-only' : 'platform-imports';
        for (const reference of references) {
          if (!ctx.coveredReferences.has(reference.node)) {
            ctx.addMarker(rule, reference, text);
          }
        }
        return true;
      }
      return true;
    });
    if (kept.some((specifier) => specifier.type !== 'ImportSpecifier')) {
      const declarationPath = root.find(j.ImportDeclaration).filter((p: Path) => p.node === declaration).paths()[0];
      ctx.addMarker('platform-imports', declarationPath, NAMESPACE_MARKER);
    }

    if (anchorIndex === -1) {
      anchorIndex = body.indexOf(declaration);
    }
    if (kept.length === 0 && specifiers.length > 0) {
      removedComments.push(...(declaration.comments ?? []));
      body.splice(body.indexOf(declaration), 1);
      ctx.changed('platform-imports');
    } else if (kept.length !== specifiers.length) {
      declaration.specifiers = kept;
      ctx.changed('platform-imports');
    }
  }

  for (const [from, to] of renames) {
    renameReferences(ctx, from, to);
  }

  for (const [imported, local] of ctx.frontendBaseRequests) {
    wanted.push({ imported, local, isType: false });
  }

  // Names the codemod writes that the file reads without binding them: an import a merge dropped, say.
  const restored: { source: string; name: string; }[] = [];
  for (const [name, { typeOnly }] of unboundNames(root, RESTORABLE_IMPORTS)) {
    const source = RESTORABLE_IMPORTS.get(name)!;
    if (source === FRONTEND_BASE) {
      if (!wanted.some((want) => want.local === name)) {
        wanted.push({ imported: name, local: name, isType: typeOnly });
      }
    } else if (!ctx.importRequests.some((request) => request.local === name)) {
      restored.push({ source, name });
    }
  }

  if (wanted.length > 0) {
    if (anchorIndex === -1 || anchorIndex > body.length) {
      anchorIndex = newImportIndex(body);
    }
    mergeIntoFrontendBaseImport(ctx, wanted, anchorIndex, removedComments);
  } else if (removedComments.length > 0) {
    // Nothing replaces the removed imports: keep their comments on whatever comes next.
    const next = body[Math.min(anchorIndex, body.length - 1)];
    if (next) {
      next.comments = [...removedComments, ...(next.comments ?? [])];
    }
  }

  for (const { source, imported, local } of ctx.importRequests) {
    ensureImport(ctx, source, imported, local);
  }
  for (const { source, name } of restored) {
    if (ensureImport(ctx, source, name, name)) {
      ctx.changed('platform-imports');
    }
  }

  // Usage examples in comments import from the platform too: only `from '...'` is rewritten there, so prose that
  // mentions the package keeps its meaning.
  const importInComment = /(from\s+['"])@edx\/frontend-platform(?:\/[\w-]+)*(['"])/g;
  root.find(j.Comment as Node).forEach((p: Path) => {
    const comment = p.value;
    const value = comment.value.replace(importInComment, `$1${FRONTEND_BASE}$2`);
    if (!comment.value.includes(MARKER_TAG) && value !== comment.value) {
      comment.value = value;
      ctx.changed('platform-imports');
    }
  });
}
