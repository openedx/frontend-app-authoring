import React from 'react';
import PropTypes from 'prop-types';
import { useHref, useParams } from 'react-router-dom';
import { FormattedMessage } from '@openedx/frontend-base';
import { Form, Card, Hyperlink } from '@openedx/paragon';

import { getAuthoringPath } from '@src/paths';
import GradeRequirements from '@src/schedule-and-details/requirements-section/grade-requirements';
import messages from './messages';

const EntranceExam = ({
  errorEffort,
  isCheckedString,
  entranceExamMinimumScorePct,
  isEditable = true,
  onChange,
}) => {
  const { courseId } = useParams();
  const showEntranceExam = isCheckedString === 'true';
  const toggleEntranceExam = () => onChange((!showEntranceExam).toString(), 'entranceExamEnabled');
  // The course outline opens in a new tab through a plain anchor, so its href needs the router's basename.
  const courseOutlineDestination = useHref(getAuthoringPath(`/course/${courseId}`));

  return (
    <Form.Group className="form-group-custom">
      <Form.Label className="h3">
        <FormattedMessage {...messages.requirementsEntrance} />
      </Form.Label>
      <Card>
        <Card.Section className="pt-2.5 pb-1 pl-3">
          <Form.Checkbox
            checked={showEntranceExam}
            onChange={toggleEntranceExam}
            disabled={!isEditable}
          >
            <FormattedMessage {...messages.requirementsEntranceCollapseTitle} />
          </Form.Checkbox>
        </Card.Section>
        {showEntranceExam && (
          <>
            <Card.Divider />
            <Card.Body className="pl-3 pt-2">
              <p className="small mb-2">
                <FormattedMessage
                  {...messages.requirementsEntranceCollapseParagraph}
                  values={{
                    hyperlink: (
                      <Hyperlink
                        destination={courseOutlineDestination}
                        target="_blank"
                        showLaunchIcon={false}
                      >
                        <FormattedMessage
                          {...messages.requirementsEntranceCollapseHyperlink}
                        />
                      </Hyperlink>
                    ),
                  }}
                />
              </p>
              <GradeRequirements
                errorEffort={errorEffort}
                entranceExamMinimumScorePct={entranceExamMinimumScorePct}
                isEditable={isEditable}
                onChange={onChange}
              />
            </Card.Body>
          </>
        )}
      </Card>
    </Form.Group>
  );
};

EntranceExam.defaultProps = {
  errorEffort: '',
  isCheckedString: '',
  entranceExamMinimumScorePct: '',
};

EntranceExam.propTypes = {
  errorEffort: PropTypes.string,
  isCheckedString: PropTypes.string,
  entranceExamMinimumScorePct: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

export default EntranceExam;
