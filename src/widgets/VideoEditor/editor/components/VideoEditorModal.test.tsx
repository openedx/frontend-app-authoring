import { fireEvent, initializeMocks, screen } from '@src/testUtils';
import { courseBlockId, courseId, renderWithVideoEditor } from '../videoEditorTestRender';
import { useLocation } from 'react-router-dom';
import VideoEditorModal from './VideoEditorModal';

/** Shows where the router is. */
const LocationProbe = () => <p data-testid="location">{useLocation().pathname}</p>;

describe('VideoEditorModal', () => {
  beforeEach(() => {
    initializeMocks();
    window.scrollTo = jest.fn();
  });

  it('shows the video settings', () => {
    renderWithVideoEditor(<VideoEditorModal isLibrary={false} />, { videoState: { videoSource: 'http://a.mp4' } });
    expect(screen.getByDisplayValue('http://a.mp4')).toBeInTheDocument();
  });

  it('returns to the course video gallery to replace the video, through the router', async () => {
    renderWithVideoEditor(
      <>
        <LocationProbe />
        <VideoEditorModal isLibrary={false} />
      </>,
      { path: '*', routerProps: { initialEntries: [`/course/${courseId}/editor/video/${courseBlockId}`] } },
    );
    fireEvent.click(await screen.findByRole('button', { name: /replace video/i }));
    // The router's location changed. A full page load would have left it where it was.
    expect(screen.getByTestId('location')).toHaveTextContent(
      `/course/${courseId}/editor/course-videos/${courseBlockId}`,
    );
  });

  it('calls onReturn instead, when given', async () => {
    const onReturn = jest.fn();
    renderWithVideoEditor(<VideoEditorModal isLibrary={false} onReturn={onReturn} />);
    fireEvent.click(await screen.findByRole('button', { name: /replace video/i }));
    expect(onReturn).toHaveBeenCalled();
  });
});
