import { useIntl } from '@edx/frontend-platform/i18n';
import { Button } from '@openedx/paragon';
import React, { ChangeEvent } from 'react';
import messages from '../messages';

import { getLettersOnLongScale, getLettersOnShortScale } from '../utils';

interface RangeSegment {
  previous: number;
  current: number;
}

interface GradingScaleSegmentProps {
  idx: number;
  value: number;
  getSegmentProps: () => { [key: string]: string; };
  handleLetterChange: (event: ChangeEvent, idx: number) => void;
  letters: [string];
  gradingSegments: RangeSegment[];
  removeGradingSegment: (idx: number) => void;
  isEditable?: boolean;
  rangeId?: string;
}

const GradingScaleSegment = ({
  idx,
  value,
  getSegmentProps,
  handleLetterChange,
  letters,
  gradingSegments,
  removeGradingSegment,
  /* istanbul ignore next */
  isEditable = true,
  rangeId,
}: GradingScaleSegmentProps) => {
  const intl = useIntl();
  const prevValue = gradingSegments[idx === 0 ? 0 : idx - 1]?.previous ?? 0;
  const segmentRightMargin = (value - prevValue) < 6 ? '0.125rem' : '1.25rem';

  // idx === 0 is the duplicate top segment rendered by the library that is
  // meant to be hidden. The CSS selector bug (`.grading-scale-segment .segment--1`
  // matches a child, not the element itself) means it leaks into the tab order.
  // We hide it from AT and remove it from the tab sequence here as well.
  if (idx === 0) {
    return (
      <div
        className="grading-scale-segment segment--1"
        data-testid="grading-scale-segment"
        aria-hidden="true"
        {...getSegmentProps()}
      />
    );
  }

  const inputAriaLabel = intl.formatMessage(messages.segmentNameInputAriaLabel);

  return (
    <div
      key={value}
      className={`grading-scale-segment segment-${idx - 1}`}
      data-testid="grading-scale-segment"
      {...getSegmentProps()}
    >
      <div
        className="grading-scale-segment-content"
        style={{
          marginRight: segmentRightMargin,
        }}
      >
        {gradingSegments.length === 2 && (
          <input
            className="grading-scale-segment-content-title m-0"
            data-testid="grading-scale-segment-input"
            aria-label={inputAriaLabel}
            aria-describedby={rangeId}
            value={getLettersOnShortScale(idx, letters, intl)}
            onChange={e => handleLetterChange(e, idx)}
            disabled={!isEditable || idx === gradingSegments.length}
          />
        )}
        {gradingSegments.length > 2 && (
          <input
            className="grading-scale-segment-content-title m-0"
            data-testid="grading-scale-segment-input"
            aria-label={inputAriaLabel}
            aria-describedby={rangeId}
            value={getLettersOnLongScale(idx, letters, gradingSegments)}
            onChange={e => handleLetterChange(e, idx)}
            disabled={!isEditable || idx === gradingSegments.length}
          />
        )}
        <span
          id={rangeId}
          data-testid="grading-scale-segment-number"
          className="grading-scale-segment-content-number m-0"
        >
          {gradingSegments[idx === 0 ? 0 : idx - 1]?.previous} - {value === 100 ? value : value - 1}
        </span>
        {idx !== gradingSegments.length && idx - 1 !== 0 && (
          <Button
            variant="link"
            size="inline"
            className="grading-scale-segment-btn-remove"
            data-testid="grading-scale-btn-remove"
            type="button"
            onClick={() => removeGradingSegment(idx)}
            disabled={!isEditable}
          >
            {intl.formatMessage(messages.removeSegmentButtonText)}
          </Button>
        )}
      </div>
    </div>
  );
};

export default GradingScaleSegment;
