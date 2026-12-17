/**
 * Authoring's query keys and query defaults.
 *
 * Every app in a frontend-base site shares the one query client the shell creates, and that client is bare (no
 * `staleTime`, three retries). So every Authoring query and mutation key starts with the app ID, built by
 * `authoringKey()`, and Authoring's defaults are registered once per client for that prefix. The prefix also keeps
 * Authoring's keys apart from other apps' in the shared cache.
 *
 * This module is imported by nearly every data module: keep its imports light.
 */
import { type QueryClient, useQueryClient } from '@tanstack/react-query';

import { appId } from './constants';
import { shouldRetryQuery } from './generic/studio-login-redirect';

/** A query or mutation key built by `authoringKey()`: the app ID, then the parts. */
export type AuthoringKey<T extends unknown[] = unknown[]> = [typeof appId, ...T];

/**
 * Build a query or mutation key: the app ID, then `parts`. Every Authoring key starts with it, so it gets
 * Authoring's query defaults and cannot collide with another app's key. Key factories build their root with it.
 */
export const authoringKey = <const T extends unknown[]>(...parts: T): AuthoringKey<T> => [appId, ...parts];

/**
 * The defaults for every Authoring query, as `master` set them on its own client: a cached answer is good for an
 * hour (several components on a page call the same hook), and a query that failed for lack of a Studio session is
 * not retried. A query's own options still win over these.
 *
 * There are no mutation defaults: `master` set none.
 */
export const authoringQueryDefaults = {
  staleTime: 60 * 60_000,
  retry: shouldRetryQuery,
};

const registeredClients = new WeakSet<QueryClient>();

/**
 * Register Authoring's query defaults on a query client for the app's key prefix. Does it once per client, so a
 * later change to the defaults for the prefix (by a site, say) is not undone.
 */
export const registerAuthoringQueryDefaults = (queryClient: QueryClient) => {
  if (registeredClients.has(queryClient)) {
    return;
  }
  queryClient.setQueryDefaults([appId], authoringQueryDefaults);
  registeredClients.add(queryClient);
};

/**
 * Register Authoring's query defaults on the client from the nearest `QueryClientProvider` (the shell's). `Main`
 * calls it, and so must anything that runs Authoring queries outside `Main` (a header widget, say).
 *
 * It registers during render, not in an effect: `useQuery` resolves its options against the client's defaults while
 * it renders, and a parent's effects run after its children have rendered, so a query mounted in the same commit
 * would miss the defaults. Registering is idempotent and changes nothing React renders, so doing it during render
 * is safe (also under Strict Mode's double render).
 */
export const useAuthoringQueryDefaults = () => {
  registerAuthoringQueryDefaults(useQueryClient());
};
