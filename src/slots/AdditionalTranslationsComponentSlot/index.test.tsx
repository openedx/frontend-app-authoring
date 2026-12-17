import { WidgetOperationTypes } from '@openedx/frontend-base';

import { addSlotOperations, initializeMocks, render } from '@src/testUtils';

import AdditionalTranslationsComponentSlot, { additionalTranslationsComponentSlotId } from '.';

describe('AdditionalTranslationsComponentSlot', () => {
  const props = {
    setIsAiTranslations: jest.fn(),
    closeTranscriptSettings: jest.fn(),
    courseId: 'course-v1:edX+DemoX+Demo_Course',
    transcriptType: 'order',
    isAiTranslationsEnabled: true,
  };

  beforeEach(() => {
    initializeMocks();
  });

  it('renders nothing by default', () => {
    const { container } = render(<AdditionalTranslationsComponentSlot {...props} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('passes its props to an appended widget', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: additionalTranslationsComponentSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.APPEND,
      component: Widget,
    }]);

    render(<AdditionalTranslationsComponentSlot {...props} />);

    expect(Widget.mock.calls[0][0]).toEqual({
      setIsAiTranslations: props.setIsAiTranslations,
      closeTranscriptSettings: props.closeTranscriptSettings,
      courseId: props.courseId,
      additionalProps: { transcriptType: 'order', isAiTranslationsEnabled: true },
    });
  });
});
