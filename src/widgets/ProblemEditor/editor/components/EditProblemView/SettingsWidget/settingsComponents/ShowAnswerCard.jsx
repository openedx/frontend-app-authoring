import React from 'react';
import PropTypes from 'prop-types';
import { FormattedMessage, useIntl } from '@openedx/frontend-base';
import { Form, Hyperlink } from '@openedx/paragon';
import { useEditorContext } from '@src/editors/EditorContext';
import SettingsOption from '../SettingsOption';
import { ShowAnswerTypesKeys } from '@src/editors/data/constants/problem';
import { ShowAnswerTypes } from '../../../../data/constants';
import messages from '../messages';
import { useAdvancedSettingsHref, useAnswerSettings } from '../hooks';

const ShowAnswerCard = ({
  showAnswer,
  updateSettings,
  defaultValue,
}) => {
  const intl = useIntl();
  const { isLibrary } = useEditorContext();
  const {
    handleShowAnswerChange,
    handleAttemptsChange,
    showAttempts,
  } = useAnswerSettings(showAnswer, updateSettings);
  const advancedSettingsHref = useAdvancedSettingsHref('showanswer');

  const currentShowAnswer = showAnswer.on || defaultValue;

  const showAnswerSection = (
    <>
      <div className="pb-2">
        <span>
          <FormattedMessage {...messages.showAnswerSettingText} />
        </span>
      </div>
      {!isLibrary && (
        <div className="pb-4">
          <Hyperlink destination={advancedSettingsHref} target="_blank">
            <FormattedMessage {...messages.advancedSettingsLinkText} />
          </Hyperlink>
        </div>
      )}
      <Form.Group className="pb-0 mb-0">
        <Form.Control
          as="select"
          value={currentShowAnswer}
          onChange={handleShowAnswerChange}
        >
          {Object.values(ShowAnswerTypesKeys).map((answerType) => {
            const optionDisplayName = intl.formatMessage(ShowAnswerTypes[answerType]);
            return (
              <option
                key={answerType}
                value={answerType}
              >
                {answerType === defaultValue
                  ? intl.formatMessage(messages.showAnswerDefaultOption, { option: optionDisplayName })
                  : optionDisplayName}
              </option>
            );
          })}
        </Form.Control>
      </Form.Group>
      {showAttempts
        && (
          <Form.Group className="pb-0 mb-0 mt-4">
            <Form.Control
              type="number"
              min={0}
              value={showAnswer.afterAttempts}
              onChange={handleAttemptsChange}
              floatingLabel={intl.formatMessage(messages.showAnswerAttemptsInputLabel)}
            />
          </Form.Group>
        )}
    </>
  );

  return (
    <SettingsOption
      title={intl.formatMessage(messages.showAnswerSettingsTitle)}
      summary={intl.formatMessage(ShowAnswerTypes[currentShowAnswer])}
    >
      {showAnswerSection}
    </SettingsOption>
  );
};

ShowAnswerCard.propTypes = {
  // eslint-disable-next-line
  showAnswer: PropTypes.any.isRequired,
  solutionExplanation: PropTypes.string,
  updateSettings: PropTypes.func.isRequired,
  defaultValue: PropTypes.string,
};
ShowAnswerCard.defaultProps = {
  solutionExplanation: '',
  defaultValue: 'finished',
};

export default ShowAnswerCard;
