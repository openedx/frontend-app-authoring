import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import ts from 'typescript';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';

import { appId } from './constants';
import { shouldRetryQuery } from './generic/studio-login-redirect';
import {
  authoringKey,
  authoringQueryDefaults,
  registerAuthoringQueryDefaults,
  useAuthoringQueryDefaults,
} from './queryClient';

const oneHour = 60 * 60_000;

describe('authoringKey', () => {
  it('puts the app ID first', () => {
    expect(authoringKey('library', 'lib:org:1', { page: 2 })).toEqual([appId, 'library', 'lib:org:1', { page: 2 }]);
    expect(authoringKey()).toEqual([appId]);
  });
});

describe('registerAuthoringQueryDefaults', () => {
  it('sets the defaults for keys built by authoringKey, and only for those', () => {
    const queryClient = new QueryClient();
    registerAuthoringQueryDefaults(queryClient);

    expect(queryClient.getQueryDefaults(authoringKey('x', 1))).toEqual(authoringQueryDefaults);
    expect(queryClient.defaultQueryOptions({ queryKey: authoringKey('x') })).toMatchObject({
      staleTime: oneHour,
      retry: shouldRetryQuery,
    });

    const foreign = queryClient.defaultQueryOptions({ queryKey: ['org.example.app', 'x'] });
    expect(foreign.staleTime).toBeUndefined();
    expect(foreign.retry).toBeUndefined();
  });

  it('lets a query\'s own options win', () => {
    const queryClient = new QueryClient();
    registerAuthoringQueryDefaults(queryClient);

    expect(queryClient.defaultQueryOptions({ queryKey: authoringKey('x'), staleTime: 0, retry: false }))
      .toMatchObject({ staleTime: 0, retry: false });
  });

  // TanStack Query applies the prefix defaults over the client's `defaultOptions`, and the query's own options over
  // both. That is why the test harness does not register them: they would undo its `retry: false`.
  it('overrides the client\'s own default options', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 5 } } });
    registerAuthoringQueryDefaults(queryClient);

    expect(queryClient.defaultQueryOptions({ queryKey: authoringKey('x') })).toMatchObject({
      staleTime: oneHour,
      retry: shouldRetryQuery,
    });
  });

  it('registers once per client, so a later change for the prefix is kept', () => {
    const queryClient = new QueryClient();
    const setQueryDefaults = jest.spyOn(queryClient, 'setQueryDefaults');

    registerAuthoringQueryDefaults(queryClient);
    queryClient.setQueryDefaults([appId], { staleTime: 5 });
    registerAuthoringQueryDefaults(queryClient);

    expect(setQueryDefaults).toHaveBeenCalledTimes(2);
    expect(queryClient.getQueryDefaults(authoringKey('x'))).toEqual({ staleTime: 5 });

    const otherClient = new QueryClient();
    registerAuthoringQueryDefaults(otherClient);
    expect(otherClient.getQueryDefaults(authoringKey('x'))).toEqual(authoringQueryDefaults);
  });
});

describe('useAuthoringQueryDefaults', () => {
  const queryFn = jest.fn(async () => 'fetched');

  const Child = () => {
    const { data } = useQuery({ queryKey: authoringKey('test'), queryFn });
    return <div>{data}</div>;
  };

  const Parent = () => {
    useAuthoringQueryDefaults();
    return <Child />;
  };

  /** Render the query over a cached answer, as when a page shows data another component already loaded. */
  const renderOverCache = async (registers: boolean) => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(authoringKey('test'), 'cached');
    render(
      <QueryClientProvider client={queryClient}>
        {registers ? <Parent /> : <Child />}
      </QueryClientProvider>,
    );
    expect(await screen.findByText(/cached|fetched/)).toBeInTheDocument();
    await act(() =>
      new Promise((resolve) => {
        setTimeout(resolve, 0);
      })
    );
    return queryClient;
  };

  beforeEach(() => {
    queryFn.mockClear();
  });

  // If the defaults were registered in an effect, the child's query would already have mounted with `staleTime: 0`.
  // It would find the cached answer stale and fetch it again.
  it('applies the defaults to a query mounted in the same commit', async () => {
    const queryClient = await renderOverCache(true);

    expect(queryFn).not.toHaveBeenCalled();
    expect(screen.getByText('cached')).toBeInTheDocument();
    const [observer] = queryClient.getQueryCache().find({ queryKey: authoringKey('test') })?.observers ?? [];
    expect(observer.options.staleTime).toBe(oneHour);
    expect(observer.options.retry).toBe(shouldRetryQuery);
  });

  // The control: the bare client's `staleTime: 0` fetches again on every mount.
  it('is what keeps the query from fetching again', async () => {
    await renderOverCache(false);

    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('fetched')).toBeInTheDocument();
  });
});

/*
 * Every query and mutation key starts with the app ID. `authoringKey()` builds it, directly or as the root of a key
 * factory. A key built without it misses Authoring's query defaults. Worse, a matching call (`invalidateQueries`,
 * `setQueryData`, ...) that builds the key differently silently misses the query.
 *
 * This walks the syntax trees of the source files (not the tests) and checks each key it can see:
 *
 * - the value of every `queryKey` and `mutationKey` property (query options, filters, `useQueries`, `queryOptions`);
 * - the key argument of the client methods that take one positionally (`getQueryData`, `setQueryData`, ...);
 * - what every key factory's members are or return.
 *
 * A key is accepted when it is a call to `authoringKey()`, a factory or a member of one, an array that starts by
 * spreading one of those, or `query.queryKey` (a key read back from the cache). A variable is followed to its
 * declaration in the enclosing scopes. An array literal that does not start that way fails the test, naming the file
 * and line.
 *
 * What it cannot see: keys that arrive through a function parameter, or from a call that is not a factory. Those are
 * listed below, each checked by hand, and the test fails when the list changes. It also cannot check what a
 * `predicate` or `queryFn` reads at a given position of a key. Those reads are listed too, because each must count
 * the app ID at position 0.
 */
describe('query keys', () => {
  const sourceFiles = (readdirSync(__dirname, { recursive: true }) as string[])
    .map((file) => file.split(path.sep).join('/'))
    .filter((file) => (
      /\.(js|jsx|ts|tsx)$/.test(file)
      && !file.endsWith('.d.ts')
      && !/\.(test|spec)\.[jt]sx?$/.test(file)
      && !/\.mock\.[jt]sx?$/.test(file)
      && !/(^|\/)__mocks__\//.test(file)
      && !['queryClient.ts', 'setupTest.js', 'setupTestEnv.js', 'testUtils.tsx'].includes(file)
    ))
    .sort();

  // `fooQueryKeys`, `buildFooQueryKey`, `FOO_QUERY_KEY`; or `fooKey(s)` when it is an object with an `all` root.
  const factoryName = /QueryKey|QUERY_KEY/;
  const keysObjectName = /Keys?$/;
  const keyProperties = new Set(['queryKey', 'mutationKey']);
  const keyArgumentMethods = new Set([
    'getQueryData',
    'setQueryData',
    'getQueryState',
    'getQueryDefaults',
    'setQueryDefaults',
    'getMutationDefaults',
    'setMutationDefaults',
  ]);

  const scriptKinds: Record<string, ts.ScriptKind> = {
    '.js': ts.ScriptKind.JS,
    '.jsx': ts.ScriptKind.JSX,
    '.ts': ts.ScriptKind.TS,
    '.tsx': ts.ScriptKind.TSX,
  };
  const sources = sourceFiles.map((file) =>
    ts.createSourceFile(
      file,
      readFileSync(path.join(__dirname, file), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      scriptKinds[path.extname(file)],
    )
  );

  const unwrap = (node: ts.Expression): ts.Expression => (
    ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)
      || ts.isNonNullExpression(node) || ts.isTypeAssertionExpression(node)
      ? unwrap(node.expression)
      : node
  );

  /** The identifier a chain such as `a.b(c)[d].e` starts with. */
  const rootIdentifier = (node: ts.Expression): ts.Identifier | undefined => {
    const expression = unwrap(node);
    if (ts.isIdentifier(expression)) {
      return expression;
    }
    if (
      ts.isPropertyAccessExpression(expression) || ts.isElementAccessExpression(expression)
      || ts.isCallExpression(expression)
    ) {
      return rootIdentifier(expression.expression);
    }
    return undefined;
  };

  // The key factories, by name: module-level objects, functions and `authoringKey()` calls. (Module-level arrays named
  // `...Keys` are lists of field names, not keys.)
  const factories = new Map<string, { source: ts.SourceFile; node: ts.Node; }>();
  sources.forEach((source) => {
    source.statements.forEach((statement) => {
      if (ts.isFunctionDeclaration(statement) && statement.name && factoryName.test(statement.name.text)) {
        factories.set(statement.name.text, { source, node: statement });
      }
      if (!ts.isVariableStatement(statement)) {
        return;
      }
      statement.declarationList.declarations.forEach((declaration) => {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) {
          return;
        }
        const { text: name } = declaration.name;
        const initializer = unwrap(declaration.initializer);
        const isKeysObject = keysObjectName.test(name) && ts.isObjectLiteralExpression(initializer)
          && initializer.properties.some((property) => property.name?.getText(source) === 'all');
        if (
          isKeysObject || (factoryName.test(name) && (
            ts.isObjectLiteralExpression(initializer) || ts.isArrowFunction(initializer)
            || ts.isFunctionExpression(initializer) || ts.isCallExpression(initializer)
          ))
        ) {
          factories.set(name, { source, node: initializer });
        }
      });
    });
  });

  const bindsName = (name: ts.BindingName, text: string): boolean => (
    ts.isIdentifier(name)
      ? name.text === text
      : name.elements.some((element) => !ts.isOmittedExpression(element) && bindsName(element.name, text))
  );

  /**
   * What an identifier refers to, looking in the enclosing scopes: a parameter (or another binding it cannot follow),
   * a variable's initializer, or nothing found in this file (an import, say).
   */
  const resolve = (identifier: ts.Identifier): 'parameter' | ts.Expression | undefined => {
    for (let scope: ts.Node | undefined = identifier.parent; scope; scope = scope.parent) {
      if (
        ts.isFunctionLike(scope) && scope.parameters.some((parameter) => bindsName(parameter.name, identifier.text))
      ) {
        return 'parameter';
      }
      if (ts.isBlock(scope) || ts.isSourceFile(scope)) {
        for (const statement of scope.statements) {
          if (ts.isVariableStatement(statement)) {
            for (const declaration of statement.declarationList.declarations) {
              if (bindsName(declaration.name, identifier.text)) {
                return ts.isIdentifier(declaration.name) && declaration.initializer
                  ? declaration.initializer
                  : 'parameter';
              }
            }
          }
        }
      }
    }
    return undefined;
  };

  type Verdict = 'ok' | 'bad' | 'unknown';

  /** Whether `node` is a key built on `authoringKey()`. */
  const judge = (node: ts.Expression, seen = new Set<ts.Node>()): Verdict => {
    const expression = unwrap(node);
    if (seen.has(expression)) {
      return 'unknown';
    }
    seen.add(expression);
    if (ts.isConditionalExpression(expression)) {
      const verdicts = [judge(expression.whenTrue, seen), judge(expression.whenFalse, seen)];
      if (verdicts.includes('bad')) {
        return 'bad';
      }
      return verdicts.includes('unknown') ? 'unknown' : 'ok';
    }
    if (ts.isArrayLiteralExpression(expression)) {
      const [first] = expression.elements;
      return first && ts.isSpreadElement(first) ? judge(first.expression, seen) : 'bad';
    }
    if (
      ts.isCallExpression(expression) && ts.isIdentifier(expression.expression)
      && expression.expression.text === 'authoringKey'
    ) {
      return 'ok';
    }
    if (ts.isPropertyAccessExpression(expression) && expression.name.text === 'queryKey') {
      return 'ok';
    }
    const root = rootIdentifier(expression);
    if (!root) {
      return 'unknown';
    }
    const target = resolve(root);
    if (target === 'parameter') {
      return 'unknown';
    }
    if (
      factories.has(root.text) && (target === undefined || target === factories.get(root.text)!.node
        || unwrap(target) === factories.get(root.text)!.node)
    ) {
      return 'ok';
    }
    // A variable: what it was built from. (Only when the key is the variable itself, not a call on it.)
    if (target && root === expression) {
      return judge(target, seen);
    }
    return 'unknown';
  };

  const violations: string[] = [];
  const unverified: string[] = [];
  const positionalReads: string[] = [];

  sources.forEach((source) => {
    const describeNode = (node: ts.Node) => node.getText(source).replace(/\s+/g, ' ');
    const check = (node: ts.Expression, context: string) => {
      const verdict = judge(node);
      if (verdict === 'bad') {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
        violations.push(`${source.fileName}:${line + 1} ${context}: ${describeNode(node)}`);
      } else if (verdict === 'unknown') {
        unverified.push(`${source.fileName} ${context}: ${describeNode(node)}`);
      }
    };

    // Whether a returned value could be a key. Some factory members return something else:
    // `xblockQueryKeys.allComponentMetadata` is a predicate.
    const isKeyShaped = (expression: ts.Expression) => {
      const e = unwrap(expression);
      return ts.isArrayLiteralExpression(e) || ts.isCallExpression(e) || ts.isConditionalExpression(e)
        || ts.isIdentifier(e) || ts.isPropertyAccessExpression(e);
    };

    // What a factory function returns: its expression body, or each `return` of its block body.
    const checkReturned = (fn: ts.FunctionLikeDeclarationBase, context: string) => {
      const { body } = fn;
      if (!body) {
        return;
      }
      if (!ts.isBlock(body)) {
        if (isKeyShaped(body)) {
          check(body, context);
        }
        return;
      }
      const visit = (child: ts.Node) => {
        if (ts.isFunctionLike(child)) {
          return;
        }
        if (ts.isReturnStatement(child) && child.expression && isKeyShaped(child.expression)) {
          check(child.expression, context);
        }
        ts.forEachChild(child, visit);
      };
      ts.forEachChild(body, visit);
    };

    const checkFactoryMember = (value: ts.Node, context: string) => {
      if (ts.isFunctionDeclaration(value)) {
        checkReturned(value, context);
        return;
      }
      const member = unwrap(value as ts.Expression);
      if (ts.isObjectLiteralExpression(member)) {
        member.properties.forEach((property) => {
          if (ts.isPropertyAssignment(property)) {
            checkFactoryMember(property.initializer, `${context}.${property.name.getText(source)}`);
          }
        });
      } else if (ts.isArrowFunction(member) || ts.isFunctionExpression(member)) {
        checkReturned(member, context);
      } else if (ts.isArrayLiteralExpression(member) || ts.isCallExpression(member)) {
        check(member, context);
      }
    };

    factories.forEach(({ source: factorySource, node }, name) => {
      if (factorySource === source) {
        checkFactoryMember(node, `factory ${name}`);
      }
    });

    const visit = (node: ts.Node) => {
      if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && keyProperties.has(node.name.text)) {
        check(node.initializer, node.name.text);
      }
      if (ts.isShorthandPropertyAssignment(node) && keyProperties.has(node.name.text)) {
        check(node.name, node.name.text);
      }
      if (
        ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)
        && keyArgumentMethods.has(node.expression.name.text) && node.arguments.length > 0
      ) {
        check(node.arguments[0], node.expression.name.text);
      }
      if (ts.isElementAccessExpression(node) && ts.isNumericLiteral(node.argumentExpression)) {
        const target = unwrap(node.expression);
        const name = ts.isPropertyAccessExpression(target) ? target.name.text : target.getText(source);
        if (keyProperties.has(name)) {
          positionalReads.push(`${source.fileName}: ${describeNode(node)}`);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  });

  it('finds the source files and the key factories', () => {
    expect(sourceFiles).toContain('library-authoring/data/apiHooks.ts');
    expect([...factories.keys()]).toEqual(expect.arrayContaining([
      'libraryAuthoringQueryKeys',
      'xblockQueryKeys',
      'courseOutlineQueryKeys',
      'buildSearchQueryKey',
      'courseDetailsKey',
      'CLIPBOARD_QUERY_KEY',
    ]));
  });

  it('builds every key it can see with authoringKey() or a factory built on it', () => {
    expect(violations).toEqual([]);
  });

  // Checked by hand: each only ever receives a key built by a factory, from the callers named.
  it('lists the keys it cannot see', () => {
    expect([...new Set(unverified)].sort()).toEqual([
      // `createGlobalState(courseOutlineQueryKeys.scrollToCourseItemId | .pasteFileNotices, ...)`, in
      // `course-outline/data/apiHooks.ts`.
      'data/apiHooks.ts queryKey: queryKey',
      'data/apiHooks.ts setQueryData: queryKey',
      // `useLibraryItemHierarchy()`: a `let`, assigned `xblockQueryKeys.componentHierarchy()` or
      // `libraryAuthoringQueryKeys.containerHierarchy()`.
      'library-authoring/data/apiHooks.ts queryKey: queryKey',
      // `rollbackOptimisticQuery(queryClient, queryKey, ...)`, where `queryKey` is a `courseOptimizerQueryKeys` key.
      'optimizer-page/data/apiHooks.ts queryKey: queryKey',
      'optimizer-page/data/apiHooks.ts setQueryData: queryKey',
      // `useLatestMutationStatus(studioHomeQueryKeys.requestCourseCreator() | .deleteCourseNotification())`.
      'studio-home/hooks.tsx mutationKey: mutationKey',
    ].sort());
  });

  // Each counts the app ID at position 0 (see `authoringKey()`).
  it('lists the reads of a key at a given position', () => {
    expect([...new Set(positionalReads)].sort()).toEqual([
      'content-tags-drawer/data/apiHooks.ts: queryKey[4]',
      'course-outline/data/apiHooks.ts: queryKey[0]',
      'course-outline/data/apiHooks.ts: queryKey[1]',
      'course-outline/data/apiHooks.ts: queryKey[2]',
      'course-outline/data/apiHooks.ts: queryKey[3]',
      'library-authoring/data/apiHooks.ts: query.queryKey[0]',
      'library-authoring/data/apiHooks.ts: query.queryKey[1]',
      'library-authoring/data/apiHooks.ts: query.queryKey[3]',
      'library-authoring/data/apiHooks.ts: query.queryKey[6]',
    ].sort());
  });
});
