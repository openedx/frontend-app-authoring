import { WidgetOperationTypes } from '@openedx/frontend-base';
import * as Yup from 'yup';

import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';

import ImageSettingsModalSlot, { imageSettingsModalSlotId } from '.';

jest.mock('@src/editors/sharedComponents/ImageUploadModal/ImageSettingsModal', () => ({
  ImageSettingsModalForm: () => 'Image settings form',
}));

describe('ImageSettingsModalSlot', () => {
  const props = {
    isOpen: true,
    close: jest.fn(),
    returnToSelection: jest.fn(),
    selection: {
      altText: 'Alt text',
      externalUrl: 'https://example.com/image.png',
      url: '/asset/image.png',
      classList: [],
    },
    imgDimensions: { width: 100, height: 50 },
    setImgDimensions: jest.fn(),
    initialValues: {
      isLocked: true,
      width: 100,
      height: 50,
      isDecorative: false,
      altText: 'Alt text',
      classList: [],
    },
    validationSchema: Yup.object(),
    handleSubmit: jest.fn(),
    processValues: jest.fn(),
  };

  beforeEach(() => {
    initializeMocks();
  });

  it('renders the image settings form by default', () => {
    render(<ImageSettingsModalSlot {...props} />);

    expect(screen.getByText('Image settings form')).toBeInTheDocument();
  });

  it('passes its props to a widget that replaces the default content', () => {
    const Widget = jest.fn<null, [object]>(() => null);
    addSlotOperations([{
      slotId: imageSettingsModalSlotId,
      id: 'org.example.widget',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      component: Widget,
    }]);

    render(<ImageSettingsModalSlot {...props} />);

    expect(screen.queryByText('Image settings form')).not.toBeInTheDocument();
    expect(Widget.mock.calls[0][0]).toEqual(props);
  });
});
