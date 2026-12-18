/* eslint-disable react/no-array-index-key */
import React from 'react';

import { splitHighlightedText } from './core/highlight';

/**
 * Render some text that contains matching words which should be highlighted
 */
const Highlight: React.FC<{ text: string; }> = ({ text }) => (
  <span>
    {splitHighlightedText(text).map((segment, idx) => (
      segment.highlighted
        ? <mark key={idx}>{segment.text}</mark>
        : <React.Fragment key={idx}>{segment.text}</React.Fragment>
    ))}
  </span>
);

export default Highlight;
