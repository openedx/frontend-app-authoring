import {
  render,
  queryByLabelText,
  queryByTestId,
  initializeMocks,
  fireEvent,
} from '@src/testUtils';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import AppCard from './AppCard';
import messages from './messages';
import appMessages from '../app-config-form/messages';

const courseId = 'course-v1:edX+TestX+Test_Course';
const selected = true;
const app = {
  id: 'legacy',
  hasFullSupport: true,
  featureIds: ['discussion-page', 'embedded-course-sections', 'wcag-2.1'],
};

describe('AppCard', () => {
  let container;

  beforeEach(() => {
    initializeMocks();
  });

  const createComponent = (data) => {
    const wrapper = render(
      <CourseAuthoringProvider courseId={courseId}>
        <AppCard
          app={data}
          onClick={() => jest.fn()}
          selected={selected}
          features={[]}
        />
      </CourseAuthoringProvider>,
    );
    container = wrapper.container;
    return container;
  };

  test('checkbox input is checked when AppCard is selected', async () => {
    const labelText = `Select ${appMessages[`appName-${app.id}`].defaultMessage}`;

    createComponent(app);

    expect(container.querySelector('[role="radio"]')).toBeChecked();
    expect(queryByLabelText(container, labelText, { selector: 'input[type="checkbox"]' })).toBeChecked();
  });

  test.each([
    [true],
    [false],
  ])('providerName and text from the app are displayed with full support %s', async (hasFullSupport) => {
    const appWithCustomSupport = { ...app, hasFullSupport };
    const title = appMessages[`appName-${appWithCustomSupport.id}`].defaultMessage;
    const text = messages[`appDescription-${appWithCustomSupport.id}`].defaultMessage;

    createComponent(appWithCustomSupport);

    expect(queryByTestId(container, 'card-title')).toHaveTextContent(title);
    expect(queryByTestId(container, 'card-text')).toHaveTextContent(text);
  });

  test('full support subtitle shown when hasFullSupport is true', async () => {
    const subtitle = messages.appFullSupport.defaultMessage;

    createComponent(app);

    expect(queryByTestId(container, 'card-subtitle')).toHaveTextContent(subtitle);
  });

  test('partial support subtitle shown when hasFullSupport is false', async () => {
    const appWithBasicSupport = { ...app, hasFullSupport: false };
    const subtitle = messages.appBasicSupport.defaultMessage;

    createComponent(appWithBasicSupport);

    expect(queryByTestId(container, 'card-subtitle')).toHaveTextContent(subtitle);
  });

  describe('selection', () => {
    test('card responds to click', async () => {
      const handleClick = jest.fn();

      const wrapper = render(
        <CourseAuthoringProvider courseId={courseId}>
          <AppCard
            app={app}
            onClick={handleClick}
            selected={false}
            features={[]}
          />
        </CourseAuthoringProvider>,
      );
      const card = wrapper.container.querySelector('[role="radio"]');

      fireEvent.click(card);

      expect(handleClick).toHaveBeenCalledWith(app.id);
    });

    test('card responds to keyDown Enter', async () => {
      const handleClick = jest.fn();

      const wrapper = render(
        <CourseAuthoringProvider courseId={courseId}>
          <AppCard
            app={app}
            onClick={handleClick}
            selected={false}
            features={[]}
          />
        </CourseAuthoringProvider>,
      );
      const card = wrapper.container.querySelector('[role="radio"]');

      fireEvent.keyDown(card, { key: 'Enter' });

      expect(handleClick).toHaveBeenCalledWith(app.id);
    });
  });
});
