import { defineMessages } from '@openedx/frontend-base';
import { AdvanceProblemKeys, ProblemTypeKeys, ShowAnswerTypesKeys } from '@src/editors/data/constants/problem';
import { StrictDict } from '@src/editors/utils';

export type ProblemType = typeof ProblemTypeKeys[keyof typeof ProblemTypeKeys];

export type AdvancedProblemType = typeof AdvanceProblemKeys[keyof typeof AdvanceProblemKeys];

export function isAdvancedProblemType(pt: ProblemType | AdvancedProblemType): pt is AdvancedProblemType {
  return Object.values(AdvanceProblemKeys).includes(pt as any);
}

/*
 * The descriptor tables below are written inside `defineMessages()` so that `npm run i18n_extract` finds them. It
 * reads messages only from `defineMessages()` calls, and from descriptors written inline in `formatMessage()` calls
 * and `<FormattedMessage>`.
 */

export const ShowAnswerTypes = StrictDict(defineMessages(
  {
    [ShowAnswerTypesKeys.ALWAYS]: {
      id: 'authoring.problemeditor.settings.showanswertype.always',
      defaultMessage: 'Always',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.ANSWERED]: {
      id: 'authoring.problemeditor.settings.showanswertype.answered',
      defaultMessage: 'Answered',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.ATTEMPTED]: {
      id: 'authoring.problemeditor.settings.showanswertype.attempted',
      defaultMessage: 'Attempted or Past Due',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.CLOSED]: {
      id: 'authoring.problemeditor.settings.showanswertype.closed',
      defaultMessage: 'Closed',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.FINISHED]: {
      id: 'authoring.problemeditor.settings.showanswertype.finished',
      defaultMessage: 'Finished',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.CORRECT_OR_PAST_DUE]: {
      id: 'authoring.problemeditor.settings.showanswertype.correct_or_past_due',
      defaultMessage: 'Correct or Past Due',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.PAST_DUE]: {
      id: 'authoring.problemeditor.settings.showanswertype.past_due',
      defaultMessage: 'Past Due',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.NEVER]: {
      id: 'authoring.problemeditor.settings.showanswertype.never',
      defaultMessage: 'Never',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.AFTER_SOME_NUMBER_OF_ATTEMPTS]: {
      id: 'authoring.problemeditor.settings.showanswertype.after_attempts',
      defaultMessage: 'After Some Number of Attempts',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.AFTER_ALL_ATTEMPTS]: {
      id: 'authoring.problemeditor.settings.showanswertype.after_all_attempts',
      defaultMessage: 'After All Attempts',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.AFTER_ALL_ATTEMPTS_OR_CORRECT]: {
      id: 'authoring.problemeditor.settings.showanswertype.after_all_attempts_or_correct',
      defaultMessage: 'After All Attempts or Correct',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
    [ShowAnswerTypesKeys.ATTEMPTED_NO_PAST_DUE]: {
      id: 'authoring.problemeditor.settings.showanswertype.attempted_no_past_due',
      defaultMessage: 'Attempted',
      description:
        'One of the choices of the problem editor\'s "Show answer" setting, which says when learners can see the answer.',
    },
  } as const,
));

export const RandomizationTypesKeys = StrictDict(
  {
    NEVER: 'never',
    ALWAYS: 'always',
    ONRESET: 'onreset',
    PERSTUDENT: 'per_student',
  } as const,
);

export const RandomizationTypes = StrictDict(defineMessages(
  {
    [RandomizationTypesKeys.ALWAYS]: {
      id: 'authoring.problemeditor.settings.RandomizationTypes.always',
      defaultMessage: 'Always',
      description: 'Option of the problem editor\'s "Randomization" setting: values are randomized on every attempt.',
    },
    [RandomizationTypesKeys.NEVER]: {
      id: 'authoring.problemeditor.settings.RandomizationTypes.never',
      defaultMessage: 'Never',
      description: 'Option of the problem editor\'s "Randomization" setting: values are never randomized.',
    },
    [RandomizationTypesKeys.ONRESET]: {
      id: 'authoring.problemeditor.settings.RandomizationTypes.onreset',
      defaultMessage: 'On Reset',
      description:
        'Option of the problem editor\'s "Randomization" setting: values are randomized when the learner resets the problem.',
    },
    [RandomizationTypesKeys.PERSTUDENT]: {
      id: 'authoring.problemeditor.settings.RandomizationTypes.perstudent',
      defaultMessage: 'Per Student',
      description: 'Option of the problem editor\'s "Randomization" setting: each learner gets values of their own.',
    },
  } as const,
));

export const GradingMethodKeys = StrictDict({
  LAST_SCORE: 'last_score',
  HIGHEST_SCORE: 'highest_score',
  AVERAGE_SCORE: 'average_score',
  FIRST_SCORE: 'first_score',
});

export type GradingMethodKey = typeof GradingMethodKeys[keyof typeof GradingMethodKeys];

export const GradingMethod = StrictDict(defineMessages({
  [GradingMethodKeys.LAST_SCORE]: {
    id: 'authoring.problemeditor.settings.gradingmethod.last_score',
    defaultMessage: 'Last score (Default)',
    description:
      'Option of the problem editor\'s "Grading Method" setting, the default: the last attempt\'s score counts.',
  },
  [GradingMethodKeys.HIGHEST_SCORE]: {
    id: 'authoring.problemeditor.settings.gradingmethod.highest_score',
    defaultMessage: 'Highest score',
    description: 'Option of the problem editor\'s "Grading Method" setting: the best attempt\'s score counts.',
  },
  [GradingMethodKeys.AVERAGE_SCORE]: {
    id: 'authoring.problemeditor.settings.gradingmethod.average_score',
    defaultMessage: 'Average score',
    description:
      'Option of the problem editor\'s "Grading Method" setting: the average of all attempts\' scores counts.',
  },
  [GradingMethodKeys.FIRST_SCORE]: {
    id: 'authoring.problemeditor.settings.gradingmethod.first_score',
    defaultMessage: 'First score',
    description: 'Option of the problem editor\'s "Grading Method" setting: the first attempt\'s score counts.',
  },
}));

export const RichTextProblems = [ProblemTypeKeys.SINGLESELECT, ProblemTypeKeys.MULTISELECT] as const;

export const settingsOlxAttributes = [
  '@_display_name',
  '@_weight',
  '@_max_attempts',
  '@_showanswer',
  '@_show_reset_button',
  '@_submission_wait_seconds',
  '@_attempts_before_showanswer_button',
  '@_grading_method',
] as const;

export const ignoredOlxAttributes = [
  '@_markdown',
  '@_url_name',
  '@_x-is-pointer-node',
  '@_markdown_edited',
  '@_copied_from_block',
  '@_copied_from_version',
] as const;
