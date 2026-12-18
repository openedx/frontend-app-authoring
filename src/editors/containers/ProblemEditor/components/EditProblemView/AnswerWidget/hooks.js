import { useState, useEffect } from 'react';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { fetchEditorContent } from '../hooks';

// `deleteAnswer`, `updateAnswer` and `setDirty` below are the matching functions from `useProblemState()`.

export const removeAnswer = ({
  answer,
  deleteAnswer,
}) =>
() => {
  deleteAnswer({
    id: answer.id,
    correct: answer.correct,
    editorState: fetchEditorContent({ format: '' }),
  });
};

export const setAnswer = ({ answer, hasSingleAnswer, updateAnswer }) => (payload) => {
  updateAnswer({ id: answer.id, hasSingleAnswer, ...payload });
};

export const setAnswerTitle = ({
  answer,
  hasSingleAnswer,
  updateAnswer,
  setDirty,
  problemType,
}) =>
(updatedTitle, isDirty) => {
  let title = updatedTitle;
  if ([ProblemTypeKeys.TEXTINPUT, ProblemTypeKeys.NUMERIC, ProblemTypeKeys.DROPDOWN].includes(problemType)) {
    title = updatedTitle.target.value;
  }
  updateAnswer({ id: answer.id, hasSingleAnswer, title });
  if (isDirty !== undefined) {
    setDirty(isDirty);
  }
};

export const setSelectedFeedback = ({ answer, hasSingleAnswer, updateAnswer }) => (value) => {
  if (value) {
    updateAnswer({
      id: answer.id,
      hasSingleAnswer,
      selectedFeedback: value,
    });
  }
};

export const setUnselectedFeedback = ({ answer, hasSingleAnswer, updateAnswer }) => (value) => {
  if (value) {
    updateAnswer({
      id: answer.id,
      hasSingleAnswer,
      unselectedFeedback: value,
    });
  }
};

export const useFeedback = (answer) => {
  const [isFeedbackVisible, setIsFeedbackVisible] = useState(false);
  useEffect(() => {
    // Show feedback fields if feedback is present
    const isVisible = !!answer.selectedFeedback || !!answer.unselectedFeedback;
    setIsFeedbackVisible(isVisible);
  }, [answer]);

  const toggleFeedback = (open) => {
    // Do not allow to hide if feedback is added
    const { selectedFeedback, unselectedFeedback } = fetchEditorContent({ format: '' });

    if (!!selectedFeedback?.[answer.id] || !!unselectedFeedback?.[answer.id]) {
      setIsFeedbackVisible(true);
      return;
    }
    setIsFeedbackVisible(open);
  };
  return {
    isFeedbackVisible,
    toggleFeedback,
  };
};

export const isSingleAnswerProblem = (problemType) => (
  problemType === ProblemTypeKeys.SINGLESELECT || problemType === ProblemTypeKeys.DROPDOWN
);

export const useAnswerContainer = ({ answers, updateField }) => {
  useEffect(() => {
    let answerCount = 0;
    answers.forEach(answer => {
      if (answer.correct) {
        answerCount += 1;
      }
    });
    updateField({ correctAnswerCount: answerCount });
  }, []);
};

export default {
  removeAnswer,
  setAnswer,
  setAnswerTitle,
  useFeedback,
  isSingleAnswerProblem,
  useAnswerContainer,
};
