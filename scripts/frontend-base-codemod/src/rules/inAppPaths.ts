/**
 * Rule 10: in-app router paths go through `getAuthoringPath()`.
 *
 * Authoring's routes are children of the site's root route, mounted at `authoring`, so an absolute router path such as
 * `/course/abc` leaves the app. In files that are not tests, a string or template literal that starts with `/` is
 * wrapped in `getAuthoringPath(...)` (imported from `@src/paths`) where it is a navigation target:
 *
 * - the first argument of a call to the function `useNavigate()` returned, whatever it is named;
 * - `to` on `Link`, `NavLink` and `Navigate` from the router, and on any element with `as={Link}` or `as={NavLink}`;
 * - the first argument of the router's `redirect()`.
 *
 * For an object target (`{ pathname, search }`), that is its `pathname`; for a conditional, each branch. Any other
 * target gets a marker, unless the rule can tell from the file itself that it is relative, not in-app (built from
 * `getSiteConfig()` or `window.location`), already under the root (a helper in `ROOTED_PATH_HELPERS`, a value in
 * `ROOTED_PATH_FIELDS`, the current location), or a local name or function that comes down to one of those.
 *
 * Route definitions (`src/routes.tsx`) and test files are left alone: tests mount pages at unprefixed paths.
 */
import { type Context, importedLocals, type Node, type Path } from '../context.ts';
import {
  AUTHORING_PATH_HELPER,
  AUTHORING_PATHS_SOURCE,
  IN_APP_PATH_MARKER,
  IN_APP_PATHS_SKIPPED,
  ROOTED_PATH_FIELDS,
  ROOTED_PATH_HELPERS,
  ROUTER_MODULES,
} from '../tables.ts';

/** `wrap`: an absolute path literal; `ok`: nothing to do; `unknown`: the rule cannot tell. */
type Verdict = 'wrap' | 'ok' | 'unknown';

const fromRouter = (source: string) => ROUTER_MODULES.includes(source);

const WRAPPERS = new Set([
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'TypeCastExpression',
  'ParenthesizedExpression',
]);

function unwrap(node: Node): Node {
  let current = node;
  while (current && WRAPPERS.has(current.type)) {
    current = current.expression;
  }
  return current;
}

const isFunction = (node: Node) =>
  node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression'
  || node?.type === 'FunctionDeclaration';

/** A value inside a path (a template's leading expression, a name's value): its literal is not ours to wrap. */
const inner = (verdict: Verdict): Verdict => (verdict === 'wrap' ? 'unknown' : verdict);

const both = (verdicts: Verdict[]): Verdict => (verdicts.every((verdict) => verdict === 'ok') ? 'ok' : 'unknown');

/** What declares a name, found by looking at the whole file (good enough: the rule only ever trusts one binding). */
type Binding =
  | { kind: 'variable'; declarator: Node; }
  | { kind: 'destructured'; declarator: Node; key: string; }
  | { kind: 'function'; node: Node; }
  | { kind: 'other'; };

class Resolver {
  ctx: Context;
  /** Local names of the helpers in `ROOTED_PATH_HELPERS`, imported under another name included. */
  helpers: Set<string>;
  seen = new Set<Node>();

  constructor(ctx: Context) {
    this.ctx = ctx;
    this.helpers = new Set(ROOTED_PATH_HELPERS);
    for (const helper of ROOTED_PATH_HELPERS) {
      for (const local of importedLocals(ctx, () => true, helper)) {
        this.helpers.add(local);
      }
    }
  }

  bindings(name: string): Binding[] {
    const { j, root } = this.ctx;
    const found: Binding[] = [];
    root.find(j.Identifier, { name }).forEach((p: Path) => {
      const parent = p.parent?.node;
      if (!parent) {
        return;
      }
      if (parent.type === 'VariableDeclarator' && parent.id === p.node) {
        found.push({ kind: 'variable', declarator: parent });
      } else if (parent.type === 'FunctionDeclaration' && parent.id === p.node) {
        found.push({ kind: 'function', node: parent });
      } else if (isFunction(parent) && parent.params.includes(p.node)) {
        found.push({ kind: 'other' });
      } else if ((parent.type === 'ObjectProperty' || parent.type === 'Property') && parent.value === p.node) {
        const pattern = p.parent.parent?.node;
        if (pattern?.type !== 'ObjectPattern') {
          return;
        }
        const declarator = p.parent.parent.parent?.node;
        const key = parent.key.type === 'Identifier' ? parent.key.name : null;
        if (declarator?.type === 'VariableDeclarator' && declarator.id === pattern && key) {
          found.push({ kind: 'destructured', declarator, key });
        } else {
          found.push({ kind: 'other' });
        }
      } else if (
        parent.type === 'AssignmentPattern' && parent.left === p.node
        || parent.type === 'ArrayPattern'
        || parent.type === 'RestElement'
        || parent.type === 'CatchClause'
        || parent.type.startsWith('Import')
      ) {
        found.push({ kind: 'other' });
      }
    });
    return found;
  }

  /**
   * The bindings of a name, when the rule can follow every one of them (several components in a file may each declare
   * the same name): none when one of them is a parameter or the like, or when the name is reassigned anywhere.
   */
  followable(name: string): Binding[] {
    const found = this.bindings(name);
    if (found.some((binding) => binding.kind === 'other')) {
      return [];
    }
    const { j, root } = this.ctx;
    const reassigned = root.find(j.AssignmentExpression, { left: { type: 'Identifier', name } }).size() > 0
      || root.find(j.UpdateExpression, { argument: { type: 'Identifier', name } }).size() > 0;
    return reassigned ? [] : found;
  }

  /** The hook or context a call reads from: `useX()` gives `useX`, `useContext(X)` gives `X`. */
  static sourceOf(init: Node): string | null {
    const call = unwrap(init);
    if (call?.type !== 'CallExpression' || call.callee.type !== 'Identifier') {
      return null;
    }
    if (call.callee.name === 'useContext') {
      const context = call.arguments[0];
      return context?.type === 'Identifier' ? context.name : null;
    }
    return call.callee.name;
  }

  static isRootedField(source: string | null, field: string): boolean {
    return source !== null && ROOTED_PATH_FIELDS.some((entry) => entry.source === source && entry.field === field);
  }

  /** Whether an expression is the site config, or the browser's location (`window.location`, `useLocation()`). */
  isOutside(node: Node): boolean {
    const current = unwrap(node);
    if (!current) {
      return false;
    }
    if (current.type === 'Identifier') {
      if (current.name === 'window') {
        return true;
      }
      const found = this.followable(current.name);
      if (found.length === 0) {
        return current.name === 'location' && this.bindings('location').length === 0;
      }
      return found.every((binding) =>
        binding.kind === 'variable' && Resolver.sourceOf(binding.declarator.init) === 'useLocation'
      );
    }
    if (current.type === 'CallExpression') {
      return current.callee.type === 'Identifier' && ['getSiteConfig', 'useLocation'].includes(current.callee.name);
    }
    if (current.type === 'MemberExpression' || current.type === 'OptionalMemberExpression') {
      return this.isOutside(current.object);
    }
    return false;
  }

  classify(node: Node): Verdict {
    const current = unwrap(node);
    if (!current || this.seen.has(current)) {
      return 'unknown';
    }
    this.seen.add(current);
    try {
      return this.classifyNode(current);
    } finally {
      this.seen.delete(current);
    }
  }

  private classifyNode(node: Node): Verdict {
    switch (node.type) {
      case 'StringLiteral':
        return node.value.startsWith('/') ? 'wrap' : 'ok';
      case 'Literal':
        return typeof node.value === 'string' && node.value.startsWith('/') ? 'wrap' : 'ok';
      case 'NumericLiteral':
      case 'NullLiteral':
      case 'UnaryExpression':
        return 'ok';
      case 'TemplateLiteral': {
        const head: string = node.quasis[0].value.cooked ?? '';
        if (head !== '' || node.expressions.length === 0) {
          return head.startsWith('/') ? 'wrap' : 'ok';
        }
        // It starts with an expression: the path is whatever that expression starts with.
        return inner(this.classify(node.expressions[0]));
      }
      case 'BinaryExpression':
        return node.operator === '+' ? inner(this.classify(node.left)) : 'unknown';
      case 'ConditionalExpression':
        return both([inner(this.classify(node.consequent)), inner(this.classify(node.alternate))]);
      case 'LogicalExpression':
        return both([inner(this.classify(node.left)), inner(this.classify(node.right))]);
      case 'ObjectExpression': {
        const pathname = node.properties.find((property: Node) =>
          (property.type === 'ObjectProperty' || property.type === 'Property') && !property.computed
          && (property.key.name ?? property.key.value) === 'pathname'
        );
        return pathname ? inner(this.classify(pathname.value)) : 'ok';
      }
      case 'Identifier':
        return this.classifyName(node.name);
      case 'MemberExpression':
      case 'OptionalMemberExpression':
        return this.classifyMember(node);
      case 'CallExpression':
      case 'OptionalCallExpression':
        return this.classifyCall(node);
      default:
        return 'unknown';
    }
  }

  private classifyName(name: string): Verdict {
    if (name === 'undefined') {
      return 'ok';
    }
    if (this.isOutside({ type: 'Identifier', name })) {
      return 'ok';
    }
    const found = this.followable(name);
    if (found.length === 0) {
      return 'unknown';
    }
    return both(found.map((binding): Verdict => {
      if (binding.kind === 'variable') {
        const { init } = binding.declarator;
        return init && !isFunction(unwrap(init)) ? inner(this.classify(init)) : 'unknown';
      }
      if (binding.kind === 'destructured') {
        const source = Resolver.sourceOf(binding.declarator.init);
        return source === 'useLocation' || Resolver.isRootedField(source, binding.key) ? 'ok' : 'unknown';
      }
      return 'unknown';
    }));
  }

  private classifyMember(node: Node): Verdict {
    if (this.isOutside(node.object)) {
      return 'ok';
    }
    const object = unwrap(node.object);
    const field = !node.computed && node.property.type === 'Identifier' ? node.property.name : null;
    if (object.type === 'Identifier' && field) {
      const found = this.followable(object.name);
      const rooted = found.length > 0 &&
        found.every((binding) =>
          binding.kind === 'variable' && Resolver.isRootedField(Resolver.sourceOf(binding.declarator.init), field)
        );
      if (rooted) {
        return 'ok';
      }
    }
    return 'unknown';
  }

  private classifyCall(node: Node): Verdict {
    const { callee } = node;
    if (callee.type === 'MemberExpression' || callee.type === 'OptionalMemberExpression') {
      return this.classifyMember(callee);
    }
    if (callee.type !== 'Identifier') {
      return 'unknown';
    }
    if (this.helpers.has(callee.name)) {
      return 'ok';
    }
    // `useMemo(() => ..., [...])` is what its function returns.
    const memoized = unwrap(node.arguments[0]);
    if (callee.name === 'useMemo' && isFunction(memoized)) {
      return this.classifyFunction(memoized);
    }
    const found = this.followable(callee.name);
    if (found.length === 0) {
      return 'unknown';
    }
    return both(found.map((binding): Verdict => {
      if (binding.kind === 'destructured') {
        return Resolver.isRootedField(Resolver.sourceOf(binding.declarator.init), binding.key) ? 'ok' : 'unknown';
      }
      let fn: Node = null;
      if (binding.kind === 'function') {
        fn = binding.node;
      } else if (binding.kind === 'variable') {
        fn = unwrap(binding.declarator.init);
        // `useCallback(() => ..., [...])` is the function it wraps.
        if (fn?.type === 'CallExpression' && fn.callee.type === 'Identifier' && fn.callee.name === 'useCallback') {
          fn = unwrap(fn.arguments[0]);
        }
      }
      return isFunction(fn) ? this.classifyFunction(fn) : 'unknown';
    }));
  }

  /** A local function: what it returns, every way it can return. */
  private classifyFunction(fn: Node): Verdict {
    if (this.seen.has(fn)) {
      return 'unknown';
    }
    if (fn.body.type !== 'BlockStatement') {
      return inner(this.classify(fn.body));
    }
    this.seen.add(fn);
    try {
      const returned: Node[] = [];
      const visit = (node: Node) => {
        if (!node || typeof node.type !== 'string') {
          return;
        }
        if (node.type === 'ReturnStatement') {
          returned.push(node.argument);
          return;
        }
        if (isFunction(node) || node.type === 'ClassBody') {
          return;
        }
        for (const [key, value] of Object.entries(node)) {
          if (key === 'loc' || key === 'comments' || key === 'leadingComments' || key === 'trailingComments') {
            continue;
          }
          if (Array.isArray(value)) {
            value.forEach(visit);
          } else if (value && typeof value === 'object') {
            visit(value);
          }
        }
      };
      fn.body.body.forEach(visit);
      return both(returned.map((argument) => (argument ? inner(this.classify(argument)) : 'ok')));
    } finally {
      this.seen.delete(fn);
    }
  }
}

export function inAppPathsRule(ctx: Context) {
  if (ctx.isTest || IN_APP_PATHS_SKIPPED.includes(ctx.relPath)) {
    return;
  }
  const { j, root } = ctx;

  const routerLocals = (name: string) => importedLocals(ctx, fromRouter, name);
  const linkLocals = new Set([...routerLocals('Link'), ...routerLocals('NavLink')]);
  const navigateElements = new Set([...linkLocals, ...routerLocals('Navigate')]);
  const redirects = new Set(routerLocals('redirect'));
  const useNavigates = new Set(routerLocals('useNavigate'));
  if (navigateElements.size === 0 && redirects.size === 0 && useNavigates.size === 0) {
    return;
  }

  // Whatever `useNavigate()` returns, under any name.
  const navigates = new Set<string>();
  root.find(j.VariableDeclarator).forEach((p: Path) => {
    const init = unwrap(p.node.init);
    if (
      p.node.id.type === 'Identifier' && init?.type === 'CallExpression' && init.callee.type === 'Identifier'
      && useNavigates.has(init.callee.name)
    ) {
      navigates.add(p.node.id.name);
    }
  });

  const resolver = new Resolver(ctx);
  let helper: string | null = null;
  const wrap = (node: Node): Node => {
    if (helper === null) {
      helper = importedLocals(ctx, () => true, AUTHORING_PATH_HELPER)[0]
        ?? ctx.requestImport(AUTHORING_PATHS_SOURCE, AUTHORING_PATH_HELPER, 'getAuthoringAppPath');
    }
    ctx.changed('in-app-paths');
    // A fresh literal, so that a JSX attribute's double quotes do not come along.
    const argument = node.type === 'StringLiteral' ? j.stringLiteral(node.value) : node;
    return j.callExpression(j.identifier(helper), [argument]);
  };

  /** Handles one target: `set` puts a wrapped value in its place. */
  const handle = (target: Node, set: (value: Node) => void, at: Path) => {
    const value = unwrap(target);
    if (value?.type === 'ObjectExpression') {
      const pathname = value.properties.find((property: Node) =>
        (property.type === 'ObjectProperty' || property.type === 'Property') && !property.computed
        && (property.key.name ?? property.key.value) === 'pathname'
      );
      if (pathname) {
        handle(pathname.value, (wrapped) => {
          pathname.value = wrapped;
          pathname.shorthand = false;
        }, at);
      }
      return;
    }
    // Each branch is a target of its own (the left of `&&` is only a condition).
    if (value?.type === 'ConditionalExpression') {
      handle(value.consequent, (wrapped) => {
        value.consequent = wrapped;
      }, at);
      handle(value.alternate, (wrapped) => {
        value.alternate = wrapped;
      }, at);
      return;
    }
    if (value?.type === 'LogicalExpression') {
      if (value.operator !== '&&') {
        handle(value.left, (wrapped) => {
          value.left = wrapped;
        }, at);
      }
      handle(value.right, (wrapped) => {
        value.right = wrapped;
      }, at);
      return;
    }
    const verdict = resolver.classify(target);
    if (verdict === 'wrap') {
      set(wrap(target));
    } else if (verdict === 'unknown') {
      ctx.addMarker('in-app-paths', at, IN_APP_PATH_MARKER);
    }
  };

  root.find(j.CallExpression).forEach((p: Path) => {
    const { callee, arguments: args } = p.node;
    if (callee.type !== 'Identifier' || args.length === 0 || args[0].type === 'SpreadElement') {
      return;
    }
    if (navigates.has(callee.name) || redirects.has(callee.name)) {
      handle(args[0], (wrapped) => {
        args[0] = wrapped;
      }, p);
    }
  });

  root.find(j.JSXOpeningElement).forEach((p: Path) => {
    const { name, attributes } = p.node;
    const attribute = (attrName: string) =>
      attributes.find((attr: Node) => attr.type === 'JSXAttribute' && attr.name.name === attrName);
    const as = attribute('as');
    const isLink = (name.type === 'JSXIdentifier' && navigateElements.has(name.name))
      || (as?.value?.type === 'JSXExpressionContainer' && as.value.expression.type === 'Identifier'
        && linkLocals.has(as.value.expression.name));
    const to = attribute('to');
    if (!isLink || !to?.value) {
      return;
    }
    const attrPath = j(p).find(j.JSXAttribute).filter((attrPath: Path) => attrPath.node === to).paths()[0];
    if (to.value.type === 'JSXExpressionContainer') {
      if (to.value.expression.type !== 'JSXEmptyExpression') {
        handle(to.value.expression, (wrapped) => {
          to.value.expression = wrapped;
        }, attrPath);
      }
    } else {
      handle(to.value, (wrapped) => {
        to.value = j.jsxExpressionContainer(wrapped);
      }, attrPath);
    }
  });
}
