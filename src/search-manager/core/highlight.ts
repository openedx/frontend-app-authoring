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
