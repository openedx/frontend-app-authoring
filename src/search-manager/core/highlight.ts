/**
 * Engine-agnostic search highlighting.
 *
 * The search request asks the engine to wrap matching words with these tags (InstantSearch's default ones),
 * and `splitHighlightedText()` splits the returned text so it can be rendered.
 */

/** Marks the start of a highlighted (matching) term. */
export const HIGHLIGHT_PRE_TAG = '__ais-highlight__';

/** Marks the end of a highlighted (matching) term. */
export const HIGHLIGHT_POST_TAG = '__/ais-highlight__';

/** A segment of a text, which is either a matching term or plain text. */
export interface TextSegment {
  text: string;
  highlighted: boolean;
}

/**
 * Splits a highlighted text into segments. Empty segments are left out, and a start tag
 * without an end tag is dropped and the rest is kept as plain text.
 *
 * ```ts
 * splitHighlightedText('Intro to __ais-highlight__circuit__/ais-highlight__s')
 * // → [{ text: 'Intro to ', highlighted: false }, { text: 'circuit', highlighted: true }, { text: 's', highlighted: false }]
 * ```
 */
export const splitHighlightedText = (text: string): TextSegment[] => {
  const segments: TextSegment[] = [];
  const add = (segmentText: string, highlighted: boolean) => {
    if (segmentText) {
      segments.push({ text: segmentText, highlighted });
    }
  };
  const [first, ...rest] = text.split(HIGHLIGHT_PRE_TAG);
  add(first, false);
  rest.forEach((part) => {
    const end = part.indexOf(HIGHLIGHT_POST_TAG);
    if (end === -1) {
      add(part, false);
    } else {
      add(part.slice(0, end), true);
      add(part.slice(end + HIGHLIGHT_POST_TAG.length), false);
    }
  });
  return segments;
};

/**
 * Returns the highlighted text of `field` in a search hit (a dot path, e.g. `published.display_name`), or `undefined`
 * if the field is not a text or the hit has no highlight for it. A snippet (from `attributesToSnippet`) is preferred
 * to the full highlighted value.
 *
 * InstantSearch search clients return them in `_snippetResult` and `_highlightResult`, which hold the document's
 * fields with each text value in `{ value }`. Other values are there as text too (`instant-meilisearch` turns a
 * `null` into `"null"`), so only text fields are read.
 */
export const highlightedValue = (hit: Record<string, any>, field: string): string | undefined => {
  const path = field.split('.');
  const at = (root: any) => path.reduce((parent, key) => parent?.[key], root);
  if (typeof at(hit) !== 'string') {
    return undefined;
  }
  // eslint-disable-next-line no-underscore-dangle
  for (const result of [hit._snippetResult, hit._highlightResult]) {
    const node = at(result);
    if (typeof node?.value === 'string') {
      return node.value;
    }
  }
  return undefined;
};
