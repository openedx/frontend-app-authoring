import {
  fireEvent,
  render,
  initializeMocks,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import messages from './messages';
import FileSection from './FileSection';
import { CourseImportProvider } from '../CourseImportContext';
import { getImportStatusApiUrl, postImportCourseApiUrl } from '../data/api';

const courseId = '123';

let axiosMock;

const renderComponent = () =>
  render(
    <CourseAuthoringProvider courseId={courseId}>
      <CourseImportProvider>
        <FileSection />
      </CourseImportProvider>
    </CourseAuthoringProvider>,
  );

describe('<FileSection />', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('should render without errors', async () => {
    renderComponent();
    expect(await screen.findByText(messages.headingTitle.defaultMessage)).toBeInTheDocument();
  });

  it('labels the file input with the course import instructions', () => {
    renderComponent();
    const input = screen.getByLabelText(messages.headingTitle.defaultMessage, { selector: 'input[type="file"]' });
    expect(input).toHaveAccessibleName(messages.headingTitle.defaultMessage);
  });

  it('opens the file picker once per keyboard or mouse activation', async () => {
    const user = userEvent.setup();
    renderComponent();
    const dropzone = screen.getByRole('button', { name: messages.headingTitle.defaultMessage });
    const input = screen.getByLabelText(messages.headingTitle.defaultMessage, { selector: 'input[type="file"]' });
    const onClick = jest.fn();
    input.addEventListener('click', onClick);

    await user.tab();
    expect(dropzone).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    onClick.mockClear();
    await user.click(dropzone);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should work Dropzone', async () => {
    axiosMock.onPost(postImportCourseApiUrl(courseId)).reply(200, { importStatus: 1 });
    axiosMock.onGet(getImportStatusApiUrl(courseId, 'example.tar.gz')).reply(200, { importStatus: 1, message: '' });
    renderComponent();

    const dropzoneElement = screen.getByTestId('dropzone');

    const file = new File(['file contents'], 'example.tar.gz', { type: 'application/gzip' });
    fireEvent.drop(dropzoneElement, { dataTransfer: { files: [file], types: ['Files'] } });

    expect(await screen.findByText('File chosen: example.tar.gz')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByTestId('dropzone')).not.toBeInTheDocument();
    });
  });
});
