/**
 * Per-file state shared by the rules: the AST, what each rule changed, the markers it left, and the imports the rules
 * asked for (materialized at the end by the platform-imports rule).
 */
import path from 'node:path';
import jscodeshift, { type ASTPath, type Collection, type JSCodeshift } from 'jscodeshift';
import { parserFor } from './parser.ts';

// AST nodes are handled loosely: Babel's node types and ast-types' builders do not line up well enough to be worth it.
// oxlint-disable-next-line typescript/no-explicit-any
export type Node = any;
export type Path = ASTPath<Node>;

export const RULES = [
  'platform-imports',
  'config-reads',
  'ensure-config',
  'merge-config',
  'jest-mocks',
  'course-authoring-alias',
  'plugin-slots',
  'marker-only',
  'dynamic-imports',
  'in-app-paths',
] as const;
export type RuleName = (typeof RULES)[number];

export interface Options {
  /** Absolute path of the repository root (where `src/` and `plugins/` live). */
  repoRoot: string;
  /** Whether `src/plugin-slots/` has been renamed to `src/slots/` (rule 7 only acts then). */
  slotsRenamed: boolean;
}

export interface MarkerRecord {
  rule: RuleName;
  text: string;
}

export interface ImportRequest {
  source: string;
  imported: string;
  local: string;
}

export const MARKER_TAG = 'FB-TODO';

const MARKER_PATTERN = new RegExp(`${MARKER_TAG}\\(([^)]*)\\): (.*?)\\s*(?:\\*/\\s*\\})?$`, 'gm');

/** Every marker in a file's source, as [area, text]. */
export function scanMarkers(source: string): [string, string][] {
  return [...source.matchAll(MARKER_PATTERN)].map((match) => [match[1], match[2]]);
}

/** The marker area: the first directory under `src/`, `plugins` for files there, `src` for top-level files. */
export function areaFor(relPath: string): string {
  const segments = relPath.split(/[\\/]/);
  if (segments[0] === 'src') {
    return segments.length > 2 ? segments[1] : 'src';
  }
  return segments[0] || 'src';
}

/**
 * Whether a file is a test or only loaded by tests: what Jest collects (`*.test.*`, `*.spec.*`, `__tests__/`), mocks
 * (`__mocks__/`, `*.mock.*`, `*.mocks.*`), the setup files, and the shared test helpers (`testUtils`,
 * `problemEditorTestUtils`, `editorTestRender`, `editorTestData`, ...). A production name that merely contains `Test`
 * (`SplitTestSidebarInfo`, after the split_test block) is not one.
 */
export function isTestFile(relPath: string): boolean {
  if (/(^|\/)(__mocks__|__tests__)\//.test(relPath)) {
    return true;
  }
  const base = path.basename(relPath);
  return /\.(test|spec|mocks?)\.[cm]?[jt]sx?$/.test(base)
    || /^setupTest/.test(base)
    || /^(test|[a-z][A-Za-z]*Test)(Utils|Render|Data)\.[cm]?[jt]sx?$/.test(base);
}

const STATEMENT_LIKE = new Set([
  'ClassMethod',
  'ClassPrivateMethod',
  'ClassProperty',
  'ClassPrivateProperty',
  'ClassAccessorProperty',
  'TSDeclareMethod',
]);

export class Context {
  j: JSCodeshift;
  root: Collection<Node>;
  options: Options;
  filePath: string;
  relPath: string;
  area: string;
  isTest: boolean;
  changedRules = new Set<RuleName>();
  markers: MarkerRecord[] = [];
  /** frontend-base names other rules need, by imported name, with the local name they used. */
  frontendBaseRequests = new Map<string, string>();
  /** Imports from other modules (`@src/config`, `@src/constants`) the rules need. */
  importRequests: ImportRequest[] = [];
  /** Identifier nodes a specific rule already left a marker for, so the generic leftover marker skips them. */
  coveredReferences = new Set<Node>();

  /** The file's original source, for rules that rebuild code from pieces of it. */
  source: string;

  constructor(j: JSCodeshift, source: string, filePath: string, options: Options) {
    this.j = j;
    this.source = source;
    this.root = j(source);
    this.options = options;
    this.filePath = filePath;
    this.relPath = path.relative(options.repoRoot, filePath).split(path.sep).join('/');
    this.area = areaFor(this.relPath);
    this.isTest = isTestFile(this.relPath);
  }

  /** A node's original source text, with the comments attached to it. */
  sourceOf(node: Node): string {
    const comments: Node[] = node.comments ?? [];
    const leading = comments.filter((comment) => comment.leading);
    const trailing = comments.filter((comment) => comment.trailing);
    const start = leading.length > 0 ? Math.min(node.start, leading[0].start) : node.start;
    const end = trailing.length > 0 ? Math.max(node.end, trailing[trailing.length - 1].end) : node.end;
    return this.source.slice(start, end);
  }

  /**
   * Parses statements written out as text. Nodes parsed this way keep their text when recast prints them, where
   * nodes built with the builders get recast's own layout.
   */
  parseStatements(code: string): Node[] {
    // The surrounding line breaks give each statement one line break on either side when recast works out the
    // spacing between statements (with none, it would run them, and their comments, together on one line).
    return this.j(`\n${code}\n`).get().node.program.body;
  }

  changed(rule: RuleName) {
    this.changedRules.add(rule);
  }

  markerText(text: string) {
    return `${MARKER_TAG}(${this.area}): ${text}`;
  }

  /**
   * Leaves `// FB-TODO(<area>): <text>` on its own line above the statement holding `target`, or a `{/* ... *\/}`
   * child above the JSX element holding it. Does nothing if the same marker is already there.
   */
  addMarker(rule: RuleName, target: Path, text: string): boolean {
    const full = this.markerText(text);
    let anchor = findAnchor(target);
    // recast trims the text children of a JSX element whose children it reprints: only put a marker among them when
    // that trimming cannot change what renders. Otherwise go up a level.
    while (anchor?.kind === 'jsx' && !trimmingIsSafe(anchor.path.parent.node.children)) {
      anchor = findAnchor(anchor.path.parent);
    }
    if (!anchor) {
      throw new Error(`${this.relPath}: no place to put marker "${text}"`);
    }
    let added: boolean;
    if (anchor.kind === 'jsx') {
      added = this.addJsxMarker(anchor.path, full);
    } else {
      added = addLineMarker(this.j, anchor.path.node, full);
    }
    if (added) {
      this.markers.push({ rule, text });
      this.changed(rule);
    }
    return added;
  }

  private addJsxMarker(childPath: Path, full: string): boolean {
    const { j } = this;
    const children: Node[] = childPath.parent.node.children;
    const index = children.indexOf(childPath.node);
    // Look back over whitespace and earlier markers for the same one.
    for (let i = index - 1; i >= 0; i -= 1) {
      const sibling = children[i];
      if (sibling.type === 'JSXText' && sibling.value.trim() === '') {
        continue;
      }
      if (sibling.type === 'JSXExpressionContainer' && sibling.expression.type === 'JSXEmptyExpression') {
        if (allComments(sibling.expression).some((comment) => isSameMarker(comment, full))) {
          return false;
        }
        continue;
      }
      break;
    }
    // Parsed rather than built, so recast prints it as written, on one line.
    const marker = jsxSnippetParser(`<>{/* ${full} */}</>`).find(j.JSXExpressionContainer).get().node;
    children.splice(index, 0, marker, j.jsxText('\n'));
    return true;
  }

  /** Asks for a name from `@openedx/frontend-base`; returns the local name to use. */
  requestFrontendBase(name: string): string {
    const existing = this.frontendBaseRequests.get(name);
    if (existing) {
      return existing;
    }
    const local = this.existingImportLocal('@openedx/frontend-base', name) ?? name;
    this.frontendBaseRequests.set(name, local);
    return local;
  }

  /** Asks for a named import from another module; returns the local name to use. */
  requestImport(source: string, imported: string, alias: string): string {
    const known = this.importRequests.find((request) => request.source === source && request.imported === imported);
    if (known) {
      return known.local;
    }
    let local = this.existingImportLocal(source, imported);
    if (!local) {
      local = isNameTaken(this, imported) ? alias : imported;
    }
    this.importRequests.push({ source, imported, local });
    return local;
  }

  private existingImportLocal(source: string, imported: string): string | null {
    let local: string | null = null;
    this.root.find(this.j.ImportDeclaration, { source: { value: source } }).forEach((declPath: Path) => {
      if (declPath.node.importKind === 'type') {
        return;
      }
      for (const specifier of declPath.node.specifiers ?? []) {
        if (
          specifier.type === 'ImportSpecifier' && specifier.imported.name === imported &&
          specifier.importKind !== 'type'
        ) {
          local = specifier.local.name;
        }
      }
    });
    return local;
  }
}

const jsxSnippetParser = jscodeshift.withParser(parserFor('snippet.tsx'));

/**
 * Whether trimming the edge whitespace of every text child (what recast does when it reprints them) leaves what JSX
 * renders unchanged: JSX already drops whitespace that touches a line break.
 */
function trimmingIsSafe(children: Node[]): boolean {
  return children.every((child) => {
    if (child.type !== 'JSXText' || child.value.trim() === '') {
      return true;
    }
    const leading = /^\s*/.exec(child.value)![0];
    const trailing = /\s*$/.exec(child.value)![0];
    return (leading === '' || leading.includes('\n')) && (trailing === '' || trailing.includes('\n'));
  });
}

/** Removes a statement, handing its comments to the statement after it so none are lost. */
export function removeStatement(statement: Path) {
  const comments: Node[] = statement.node.comments ?? [];
  const siblings: Node[] | undefined = statement.parentPath?.value;
  if (comments.length > 0 && Array.isArray(siblings)) {
    const index = siblings.indexOf(statement.node);
    const next = siblings[index + 1] ?? siblings[index - 1];
    if (next) {
      for (const comment of comments) {
        Object.assign(comment, { leading: true, trailing: false });
      }
      next.comments = [...comments, ...(next.comments ?? [])];
    }
  }
  statement.prune();
}

/** Every comment attached to a node, however the parser or recast attached it. */
export function allComments(node: Node): Node[] {
  return [
    ...(node.comments ?? []),
    ...(node.leadingComments ?? []),
    ...(node.innerComments ?? []),
    ...(node.trailingComments ?? []),
  ];
}

const MARKER_AREA = new RegExp(`^${MARKER_TAG}\\([^)]*\\): `);

/**
 * Whether a comment is the marker `full`, whatever its area: a marker left before a directory was renamed stands for
 * the same thing as one under the new area name.
 */
export function isSameMarker(comment: Node, full: string): boolean {
  const value: string = comment.value.trim();
  return MARKER_AREA.test(value) && value.replace(MARKER_AREA, '') === full.replace(MARKER_AREA, '');
}

export function hasMarker(node: Node, full: string): boolean {
  return allComments(node).some((comment) => isSameMarker(comment, full));
}

function addLineMarker(j: JSCodeshift, node: Node, full: string): boolean {
  if (hasMarker(node, full)) {
    return false;
  }
  const comment = j.commentLine(` ${full}`);
  Object.assign(comment, { leading: true, trailing: false });
  const comments: Node[] = node.comments ?? [];
  // Keep markers together and ahead of other leading comments, so `eslint-disable-next-line` and JSDoc stay put.
  let index = 0;
  while (index < comments.length && comments[index].leading && comments[index].value.trim().startsWith(MARKER_TAG)) {
    index += 1;
  }
  comments.splice(index, 0, comment);
  node.comments = comments;
  return true;
}

type Anchor = { kind: 'jsx'; path: Path; } | { kind: 'statement'; path: Path; };

/** Finds where a marker for `target` goes: the nearest enclosing statement or JSX child, whichever comes first. */
export function findAnchor(target: Path): Anchor | null {
  let current: Path | null = target;
  while (current) {
    const { node } = current;
    const parentNode = current.parent?.node;
    if (
      parentNode && (parentNode.type === 'JSXElement' || parentNode.type === 'JSXFragment')
      && current.parentPath?.name === 'children'
    ) {
      return { kind: 'jsx', path: current };
    }
    const isStatement = (node.type.endsWith('Statement') && node.type !== 'BlockStatement')
      || node.type.endsWith('Declaration')
      || STATEMENT_LIKE.has(node.type);
    if (isStatement && node.type !== 'ExportSpecifier') {
      if (
        parentNode && (parentNode.type === 'ExportNamedDeclaration' || parentNode.type === 'ExportDefaultDeclaration')
      ) {
        return { kind: 'statement', path: current.parent };
      }
      return { kind: 'statement', path: current };
    }
    current = current.parent;
  }
  return null;
}

/** Whether an identifier path is a reference to a binding (not a property name, label or import specifier). */
export function isReference(identifierPath: Path): boolean {
  const node = identifierPath.node;
  const parent = identifierPath.parent?.node;
  if (!parent) {
    return true;
  }
  switch (parent.type) {
    case 'ImportSpecifier':
    case 'ImportDefaultSpecifier':
    case 'ImportNamespaceSpecifier':
      return false;
    case 'ExportSpecifier':
      return parent.local === node;
    case 'MemberExpression':
    case 'OptionalMemberExpression':
      return parent.object === node || parent.computed;
    case 'ObjectProperty':
    case 'Property':
      return parent.value === node || parent.computed;
    case 'ObjectMethod':
    case 'ClassMethod':
    case 'ClassPrivateMethod':
    case 'ClassProperty':
    case 'ClassPrivateProperty':
    case 'TSDeclareMethod':
    case 'TSPropertySignature':
    case 'TSMethodSignature':
      return parent.key !== node || parent.computed;
    case 'TSQualifiedName':
      return parent.left === node;
    case 'JSXAttribute':
      return false;
    case 'JSXMemberExpression':
      return parent.object === node;
    case 'LabeledStatement':
    case 'BreakStatement':
    case 'ContinueStatement':
      return false;
    default:
      return true;
  }
}

/** Every reference to `name` in the file (identifiers and JSX element names). */
export function findReferences(ctx: Context, name: string): Path[] {
  const { j, root } = ctx;
  const found: Path[] = [];
  root.find(j.Identifier, { name }).forEach((p: Path) => {
    if (isReference(p)) {
      found.push(p);
    }
  });
  root.find(j.JSXIdentifier, { name }).forEach((p: Path) => {
    if (isReference(p)) {
      found.push(p);
    }
  });
  return found;
}

/** Where an identifier names a type, however deep inside it sits (`Foo[]`, `Pick<Foo, 'x'>`, `implements Foo`). */
const TYPE_CONTEXTS = new Set([
  'TSTypeReference',
  'TSExpressionWithTypeArguments',
  'TSInterfaceHeritage',
  'TSClassImplements',
  'TSImportType',
]);

/** Whether an identifier sits inside a type (`Foo[]`, `Pick<Foo, 'x'>`, `implements Foo`). */
function inTypeContext(p: Path): boolean {
  for (let current = p.parent; current; current = current.parent) {
    if (TYPE_CONTEXTS.has(current.node.type)) {
      return true;
    }
  }
  return false;
}

/**
 * Whether a local name is used anywhere but as a type. A type imported without `type` and only used as one is fine:
 * TypeScript and Babel drop the import, and `isolatedModules` allows it.
 */
export function usedAsValue(root: Collection<Node>, local: string): boolean {
  let found = false;
  const visit = (p: Path) => {
    if (found || !isReference(p) || inTypeContext(p)) {
      return;
    }
    found = true;
  };
  root.find(jscodeshift.Identifier, { name: local }).forEach(visit);
  root.find(jscodeshift.JSXIdentifier, { name: local }).forEach(visit);
  return found;
}

/** What a declared name can sit inside of, between it and what declares it (`const { a: [b = 1] } = x`). */
const PATTERNS = new Set(['ObjectPattern', 'ArrayPattern', 'RestElement', 'TSParameterProperty']);

/** What declares a name in its `id` (or, for a type parameter, its `name`). */
const DECLARED_BY_ID = new Set([
  'VariableDeclarator',
  'FunctionDeclaration',
  'FunctionExpression',
  'ClassDeclaration',
  'ClassExpression',
  'TSDeclareFunction',
  'TSTypeAliasDeclaration',
  'TSInterfaceDeclaration',
  'TSEnumDeclaration',
  'TSEnumMember',
  'TSModuleDeclaration',
  'TSImportEqualsDeclaration',
  'TSTypeParameter',
]);

/** What declares names in its parameters (`params`, or `parameters` for Babel's TypeScript signatures). */
const DECLARED_BY_PARAMS = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'ObjectMethod',
  'ClassMethod',
  'ClassPrivateMethod',
  'TSDeclareFunction',
  'TSDeclareMethod',
  'TSFunctionType',
  'TSConstructorType',
  'TSCallSignatureDeclaration',
  'TSConstructSignatureDeclaration',
  'TSMethodSignature',
  'TSIndexSignature',
]);

/**
 * Whether an identifier declares a name in some scope (a variable, parameter, function, class, import, type, enum,
 * namespace or type parameter), or is assigned to (`x = 1`, `for (x of y)`), which an import could not be.
 */
export function isBinding(p: Path): boolean {
  let child: Node = p.node;
  let current: Path | null = p.parent;
  while (current) {
    const node = current.node;
    if (node.type === 'ObjectProperty' || node.type === 'Property') {
      // Only a property's value inside a destructuring pattern is declared; the rest is a key or a default.
      if (node.value !== child || current.parent?.node.type !== 'ObjectPattern') {
        return false;
      }
    } else if (node.type === 'AssignmentPattern') {
      if (node.left !== child) {
        return false;
      }
    } else if (!PATTERNS.has(node.type)) {
      break;
    }
    child = node;
    current = current.parent;
  }
  const owner = current?.node;
  if (!owner) {
    return false;
  }
  switch (owner.type) {
    case 'ImportSpecifier':
    case 'ImportDefaultSpecifier':
    case 'ImportNamespaceSpecifier':
      return owner.local === child;
    case 'CatchClause':
      return owner.param === child;
    case 'AssignmentExpression':
    case 'ForInStatement':
    case 'ForOfStatement':
      return owner.left === child;
    case 'UpdateExpression':
      return true;
    default:
      return (DECLARED_BY_ID.has(owner.type) && (owner.id === child || owner.name === child))
        || (DECLARED_BY_PARAMS.has(owner.type)
          && [...(owner.params ?? []), ...(owner.parameters ?? [])].includes(child));
  }
}

/**
 * Whether an identifier reads a name from the enclosing scopes: `isReference`, minus what does not name a local
 * binding (the names in `export { a } from '...'`, `export * as a`, `#a`, `import.meta`, `{ a: 1 }` keys in any
 * kind of class or object member, and lowercase JSX tags such as `<div>`, which are HTML elements).
 */
function readsScope(p: Path): boolean {
  if (!isReference(p)) {
    return false;
  }
  const node = p.node;
  const parent = p.parent?.node;
  if (!parent) {
    return true;
  }
  if (parent.key === node && parent.value !== node && !parent.computed) {
    return false;
  }
  switch (parent.type) {
    case 'ExportSpecifier':
      return !p.parent.parent?.node.source;
    case 'ExportNamespaceSpecifier':
    case 'ExportDefaultSpecifier':
    case 'PrivateName':
    case 'MetaProperty':
    case 'JSXNamespacedName':
      return false;
    case 'JSXOpeningElement':
    case 'JSXClosingElement':
      return !/^[a-z]/.test(node.name);
    default:
      return true;
  }
}

/**
 * Which of `names` the file reads without binding them anywhere, and whether each is only read as a type. A name the
 * file binds in any scope is left out even where it is read outside that scope: telling which reads the binding
 * covers is not worth the risk of guessing wrong.
 */
export function unboundNames(
  root: Collection<Node>,
  names: { has(name: string): boolean; },
): Map<string, { typeOnly: boolean; }> {
  const bound = new Set<string>();
  const read = new Map<string, boolean>();
  const seen = new Set<Node>();
  const visit = (p: Path) => {
    const { name } = p.node;
    if (seen.has(p.node) || typeof name !== 'string' || !names.has(name)) {
      return;
    }
    seen.add(p.node);
    if (isBinding(p)) {
      bound.add(name);
    } else if (readsScope(p)) {
      read.set(name, (read.get(name) ?? true) && inTypeContext(p));
    }
  };
  root.find(jscodeshift.Identifier).forEach(visit);
  root.find(jscodeshift.JSXIdentifier).forEach(visit);
  // Babel gives a type parameter its name as a string, not an identifier.
  root.find(jscodeshift.TSTypeParameter).forEach((p: Path) => {
    if (typeof p.node.name === 'string') {
      bound.add(p.node.name);
    }
  });
  return new Map(
    [...read].filter(([name]) => !bound.has(name)).map(([name, typeOnly]) => [name, { typeOnly }]),
  );
}

/** Whether `name` is already used for anything in the file. */
export function isNameTaken(ctx: Context, name: string): boolean {
  return findReferences(ctx, name).length > 0
    || ctx.root.find(ctx.j.ImportSpecifier, { local: { name } }).size() > 0
    || ctx.root.find(ctx.j.ImportDefaultSpecifier, { local: { name } }).size() > 0;
}

/** The local names under which `imported` is imported from any module matching `sourceTest`. */
export function importedLocals(ctx: Context, sourceTest: (source: string) => boolean, imported: string): string[] {
  const locals: string[] = [];
  ctx.root.find(ctx.j.ImportDeclaration).forEach((declPath: Path) => {
    if (!sourceTest(declPath.node.source.value)) {
      return;
    }
    for (const specifier of declPath.node.specifiers ?? []) {
      if (specifier.type === 'ImportSpecifier' && specifier.imported.name === imported) {
        locals.push(specifier.local.name);
      }
    }
  });
  return locals;
}

/** Whether a call is `jest.<method>(...)`. */
export function isJestCall(node: Node, methods: string[]): boolean {
  return node.type === 'CallExpression'
    && node.callee.type === 'MemberExpression'
    && node.callee.object.type === 'Identifier'
    && node.callee.object.name === 'jest'
    && node.callee.property.type === 'Identifier'
    && methods.includes(node.callee.property.name);
}

export function stringValue(node: Node): string | null {
  if (!node) {
    return null;
  }
  if (node.type === 'StringLiteral' || (node.type === 'Literal' && typeof node.value === 'string')) {
    return node.value;
  }
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
    return node.quasis[0].value.cooked;
  }
  return null;
}
