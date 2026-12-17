/**
 * Rule 5: `jest.mock('@edx/frontend-platform[/sub]', factory)` becomes one
 * `jest.mock('@openedx/frontend-base', () => ({ ...jest.requireActual('@openedx/frontend-base'), <mocked names> }))`.
 */
import { type Context, isJestCall, type Node, type Path, stringValue } from '../context.ts';
import { FRONTEND_BASE, mapPlatformName, PLATFORM_PATTERN } from '../tables.ts';

export const MOCK_WITHOUT_FACTORY_MARKER =
  'this mock has no factory, and automocking all of @openedx/frontend-base is not the same: mock only the names you need, with jest.requireActual(\'@openedx/frontend-base\')';
export const MOCK_COMPLEX_MARKER =
  'port this mock by hand: jest.mock(\'@openedx/frontend-base\', () => ({ ...jest.requireActual(\'@openedx/frontend-base\'), <the mocked names> }))';
export const UNMOCK_MARKER =
  'jest.unmock of a platform module: check what it undoes now that everything comes from @openedx/frontend-base';
export const mockNoEquivalentMarker = (names: string[]) =>
  `this mock replaces ${names.join(', ')}, which frontend-base does not have: rework the test`;
export const MOCK_DUPLICATE_MARKER =
  'two platform mocks define the same name: merge them into one @openedx/frontend-base mock by hand';
export const MOCK_EXISTING_MARKER = 'merge this mock into the existing @openedx/frontend-base mock by hand';

function platformSubpath(spec: string | null): string | null {
  if (spec === null) {
    return null;
  }
  const match = PLATFORM_PATTERN.exec(spec);
  return match ? (match[1] ?? '') : null;
}

function isRequireActualOf(node: Node, test: (spec: string) => boolean): boolean {
  if (!isJestCall(node, ['requireActual'])) {
    return false;
  }
  const spec = stringValue(node.arguments[0]);
  return spec !== null && test(spec);
}

/** The object a factory returns, if it is `() => ({...})` or `() => { return {...}; }`, or null. */
function factoryObject(factory: Node): Node {
  if (!factory || (factory.type !== 'ArrowFunctionExpression' && factory.type !== 'FunctionExpression')) {
    return null;
  }
  if (factory.params.length > 0 || factory.async) {
    return null;
  }
  const { body } = factory;
  if (body.type === 'ObjectExpression') {
    return body;
  }
  if (body.type === 'BlockStatement' && body.body.length === 1 && body.body[0].type === 'ReturnStatement') {
    const argument = body.body[0].argument;
    return argument?.type === 'ObjectExpression' ? argument : null;
  }
  return null;
}

function keyName(property: Node): string | null {
  if (property.computed) {
    return null;
  }
  if (property.key.type === 'Identifier') {
    return property.key.name;
  }
  return stringValue(property.key);
}

interface Translation {
  /** The properties to keep, in order, with the frontend-base name each must have. */
  properties: { node: Node; name: string; }[];
}

/** Works out how a platform mock's properties translate, or why they cannot, without changing anything. */
function analyze(subpath: string, object: Node): Translation | { marker: string; } {
  const properties: Translation['properties'] = [];
  const noEquivalent: string[] = [];
  for (const property of object.properties) {
    if (property.type === 'SpreadElement') {
      if (isRequireActualOf(property.argument, (spec) => platformSubpath(spec) !== null || spec === FRONTEND_BASE)) {
        continue;
      }
      return { marker: MOCK_COMPLEX_MARKER };
    }
    if (property.type !== 'ObjectProperty' && property.type !== 'ObjectMethod' && property.type !== 'Property') {
      return { marker: MOCK_COMPLEX_MARKER };
    }
    const name = keyName(property);
    if (name === null) {
      return { marker: MOCK_COMPLEX_MARKER };
    }
    const mapping = mapPlatformName(subpath, name);
    if (mapping.known && mapping.target === null) {
      noEquivalent.push(name);
      continue;
    }
    properties.push({ node: property, name: mapping.known ? (mapping.target as string) : name });
  }
  if (noEquivalent.length > 0) {
    return { marker: mockNoEquivalentMarker(noEquivalent) };
  }
  return { properties };
}

/** A property's source text, with its comments and under its frontend-base name. */
function propertyText(ctx: Context, property: Node, name: string): string {
  if (keyName(property) === name) {
    return ctx.sourceOf(property);
  }
  // A renamed key (`AppProvider`, `configure`): rebuilt around the original value, without its comments.
  if (property.shorthand) {
    return `${name}: ${ctx.source.slice(property.value.start, property.value.end)}`;
  }
  return `${name}${ctx.source.slice(property.key.end, property.end)}`;
}

/**
 * The merged mock, written out and parsed rather than built from nodes, so recast prints it as written (it would
 * otherwise put blank lines around multi-line properties).
 */
function buildMock(ctx: Context, properties: string[]): Node {
  const lines = [
    `jest.mock('${FRONTEND_BASE}', () => ({`,
    `  ...jest.requireActual('${FRONTEND_BASE}'),`,
    ...properties.map((text) => `  ${text},`),
    '}));',
  ];
  return ctx.parseStatements(lines.join('\n'))[0].expression;
}

function isInside(p: Path, nodes: Set<Node>): boolean {
  for (let current: Path | null = p; current; current = current.parent) {
    if (nodes.has(current.node)) {
      return true;
    }
  }
  return false;
}

export function jestMocksRule(ctx: Context) {
  const { j, root } = ctx;
  const candidates: { statement: Path; translation: Translation; }[] = [];
  const leftAlone = new Set<Node>();

  root.find(j.CallExpression).forEach((p: Path) => {
    const { node } = p;
    if (!isJestCall(node, ['mock', 'doMock'])) {
      return;
    }
    const subpath = platformSubpath(stringValue(node.arguments[0]));
    if (subpath === null) {
      return;
    }
    if (node.arguments.length < 2) {
      leftAlone.add(node);
      ctx.addMarker('jest-mocks', p, MOCK_WITHOUT_FACTORY_MARKER);
      return;
    }
    const object = factoryObject(node.arguments[1]);
    const statement = p.parent;
    if (
      !object || node.arguments.length > 2 || node.callee.property.name !== 'mock'
      || statement.node.type !== 'ExpressionStatement'
    ) {
      leftAlone.add(node);
      ctx.addMarker('jest-mocks', p, MOCK_COMPLEX_MARKER);
      return;
    }
    const result = analyze(subpath, object);
    if ('marker' in result) {
      leftAlone.add(node);
      ctx.addMarker('jest-mocks', p, result.marker);
      return;
    }
    candidates.push({ statement, translation: result });
  });

  if (candidates.length > 0) {
    const names = new Set<string>();
    let duplicate = false;
    for (const { translation } of candidates) {
      for (const { name } of translation.properties) {
        duplicate ||= names.has(name);
        names.add(name);
      }
    }
    const existing = root.find(j.CallExpression).filter((p: Path) =>
      isJestCall(p.node, ['mock', 'doMock']) && stringValue(p.node.arguments[0]) === FRONTEND_BASE
    );
    if (duplicate || existing.size() > 0) {
      for (const { statement } of candidates) {
        leftAlone.add(statement.node.expression);
        ctx.addMarker('jest-mocks', statement, duplicate ? MOCK_DUPLICATE_MARKER : MOCK_EXISTING_MARKER);
      }
    } else {
      const properties = candidates.flatMap(({ translation }) =>
        translation.properties.map(({ node, name }) => propertyText(ctx, node, name))
      );
      const [first, ...rest] = candidates;
      first.statement.node.expression = buildMock(ctx, properties);
      for (const { statement } of rest) {
        const comments = statement.node.comments ?? [];
        if (comments.length > 0) {
          first.statement.node.comments = [...(first.statement.node.comments ?? []), ...comments];
        }
        statement.prune();
      }
      ctx.changed('jest-mocks');
    }
  }

  // Leftover requireActual/unmock calls on platform modules, outside the mocks left alone above.
  root.find(j.CallExpression).forEach((p: Path) => {
    const { node } = p;
    if (platformSubpath(stringValue(node.arguments[0])) === null || isInside(p, leftAlone)) {
      return;
    }
    if (isJestCall(node, ['requireActual', 'requireMock'])) {
      node.arguments[0] = j.stringLiteral(FRONTEND_BASE);
      ctx.changed('jest-mocks');
    } else if (isJestCall(node, ['unmock', 'dontMock'])) {
      ctx.addMarker('jest-mocks', p, UNMOCK_MARKER);
    }
  });
}
