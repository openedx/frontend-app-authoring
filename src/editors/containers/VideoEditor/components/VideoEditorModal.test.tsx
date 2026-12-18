import { fireEvent, initializeMocks, screen } from '@src/testUtils';
import * as appHooks from '@src/editors/hooks';
import { courseBlockId, courseId, renderWithVideoEditor } from '../videoEditorTestRender';
import VideoEditorModal from './VideoEditorModal';

describe('VideoEditorModal', () => {
  beforeEach(() => {
    initializeMocks();
    window.scrollTo = jest.fn();
  });

  it('shows the video settings', () => {
    renderWithVideoEditor(<VideoEditorModal isLibrary={false} />, { videoState: { videoSource: 'http://a.mp4' } });
    expect(screen.getByDisplayValue('http://a.mp4')).toBeInTheDocument();
  });

  it('returns to the course video gallery to replace the video', async () => {
    const navigateTo = jest.spyOn(appHooks, 'navigateTo').mockImplementation(() => {});
    renderWithVideoEditor(<VideoEditorModal isLibrary={false} />);
    fireEvent.click(await screen.findByRole('button', { name: /replace video/i }));
    expect(navigateTo).toHaveBeenCalledWith(`/course/${courseId}/editor/course-videos/${courseBlockId}`);
  });

  it('calls onReturn instead, when given', async () => {
    const onReturn = jest.fn();
    renderWithVideoEditor(<VideoEditorModal isLibrary={false} onReturn={onReturn} />);
    fireEvent.click(await screen.findByRole('button', { name: /replace video/i }));
    expect(onReturn).toHaveBeenCalled();
  });
});
