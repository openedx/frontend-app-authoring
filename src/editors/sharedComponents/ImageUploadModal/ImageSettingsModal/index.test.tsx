import { WidgetOperationTypes } from '@openedx/frontend-base';
import { Form } from '@openedx/paragon';
import { imageAdditionalSettingsSlotId } from '@src/slots/ImageAdditionalSettingsSlot';
import { imageSettingsModalSlotId, type ImageSettingsModalSlotProps } from '@src/slots/ImageSettingsModalSlot';
import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';
import { fireEvent } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useFormikContext } from 'formik';
import React from 'react';
import * as Yup from 'yup';
import ImageSettingsModal, { ImageSettingsModalForm } from '.';
import messages from './messages';
import type { ImageConfig } from './types';

describe('ImageSettingsModal', () => {
  const props = {
    isOpen: true,
    selection: {
      altText: 'AlTTExt',
      externalUrl: 'ExtERNALurL',
      url: 'UrL',
      classList: [],
    },
    close: jest.fn().mockName('props.close'),
    returnToSelection: jest.fn().mockName('props.returnToSelector'),
    saveToEditor: jest.fn().mockName('props.saveToEditor'),
  };
  const user = userEvent.setup();
  beforeEach(() => {
    initializeMocks();
  });
  test('Test null altText', () => {
    render(<ImageSettingsModal {...props} selection={{ ...props.selection, altText: null }} />);
    expect(screen.getByText('Image Settings')).toBeInTheDocument();
  });
  test('Test clicking replace image', async () => {
    render(<ImageSettingsModal {...props} />);
    await user.click(screen.getByRole('button', { name: /replace image/i }));
    expect(props.returnToSelection).toHaveBeenCalled();
  });
  test('Test clicking cancel', async () => {
    render(<ImageSettingsModal {...props} />);
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(props.close).toHaveBeenCalled();
  });
  describe('Alt Text Editing', () => {
    test('Empty Alt Text raises error if image is not decorative', async () => {
      render(<ImageSettingsModal {...props} />);
      await user.clear(screen.getByRole('textbox', { name: /alt text/i }));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(screen.getByText(messages.altTextLocalFeedback.defaultMessage)).toBeInTheDocument();
      expect(screen.getByText(messages.altTextError.defaultMessage)).toBeInTheDocument();
      expect(props.saveToEditor).not.toHaveBeenCalled();
    });
    test('Error can be dismissed', async () => {
      render(<ImageSettingsModal {...props} />);
      await user.clear(screen.getByRole('textbox', { name: /alt text/i }));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(screen.getByText(messages.altTextError.defaultMessage)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Dismiss' }));
      expect(screen.queryByText(messages.altTextError.defaultMessage)).not.toBeInTheDocument();
    });
    test('Empty Alt Text doesn\'t raise error if image is decorative', async () => {
      render(<ImageSettingsModal {...props} />);
      await user.clear(screen.getByRole('textbox', { name: /alt text/i }));
      await user.click(screen.getByRole('checkbox', { name: /decorative/i }));
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(screen.queryByText(messages.altTextLocalFeedback.defaultMessage)).not.toBeInTheDocument();
      expect(screen.queryByText(messages.altTextError.defaultMessage)).not.toBeInTheDocument();
      expect(props.saveToEditor).toHaveBeenCalled();
    });
    test('If alt text is entered it does not raise any error', async () => {
      render(<ImageSettingsModal {...props} />);
      await user.type(screen.getByRole('textbox', { name: /alt text/i }), 'some text');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(screen.queryByText(messages.altTextLocalFeedback.defaultMessage)).not.toBeInTheDocument();
      expect(screen.queryByText(messages.altTextError.defaultMessage)).not.toBeInTheDocument();
      expect(props.saveToEditor).toHaveBeenCalled();
    });
    test('It passes alt text containing quotes through to saveToEditor', async () => {
      render(<ImageSettingsModal {...props} />);
      const altTextBox = screen.getByRole('textbox', { name: /alt text/i });
      await user.clear(altTextBox);
      await user.type(altTextBox, 'some text that "has quotes"');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(props.saveToEditor).toHaveBeenCalledWith(
        expect.objectContaining({ altText: 'some text that "has quotes"' }),
      );
    });
  });
  describe('Image Dimensions Editing', () => {
    function mockImageLoad(naturalWidth, naturalHeight) {
      const img = screen.getByRole('img');
      Object.defineProperty(img, 'naturalWidth', { value: naturalWidth });
      Object.defineProperty(img, 'naturalHeight', { value: naturalHeight });
      fireEvent.load(img);
    }

    test('Image dimensions are editable and saved correctly', async () => {
      render(<ImageSettingsModal {...props} />);
      mockImageLoad(1920, 1080);
      await user.type(await screen.findByRole('textbox', { name: /width/i }), '1280');
      await user.type(screen.getByRole('textbox', { name: /height/i }), '720');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(screen.queryByText(messages.dimensionLocalFeedback.defaultMessage)).not.toBeInTheDocument();
      expect(props.saveToEditor).toHaveBeenCalled();
    });

    test('Image dimensions are editable and saved correctly with percentages', async () => {
      render(<ImageSettingsModal {...props} />);
      mockImageLoad(1920, 1080);
      await user.type(await screen.findByRole('textbox', { name: /width/i }), '75%');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(screen.queryByText(messages.dimensionLocalFeedback.defaultMessage)).not.toBeInTheDocument();
      expect(props.saveToEditor).toHaveBeenCalled();
    });

    test('Preserve dimensions when reediting', async () => {
      render(
        <ImageSettingsModal
          {...props}
          selection={{ ...props.selection, width: '1280', height: '720' }}
        />,
      );
      mockImageLoad(1920, 1080);
      const widthInput = await screen.findByRole('textbox', { name: /width/i });
      const heightInput = screen.getByRole('textbox', { name: /height/i });
      expect(widthInput).toHaveValue('1280');
      expect(heightInput).toHaveValue('720');
    });

    test('Use original dimensions for new images', async () => {
      render(<ImageSettingsModal {...props} />);
      mockImageLoad(1920, 1080);
      const widthInput = await screen.findByRole('textbox', { name: /width/i });
      const heightInput = screen.getByRole('textbox', { name: /height/i });
      expect(widthInput).toHaveValue('1920');
      expect(heightInput).toHaveValue('1080');
    });

    test('Use original dimensions when selection dimensions are null', async () => {
      render(
        <ImageSettingsModal
          {...props}
          selection={{ ...props.selection, width: null, height: null }}
        />,
      );
      mockImageLoad(1920, 1080);
      const widthInput = await screen.findByRole('textbox', { name: /width/i });
      const heightInput = screen.getByRole('textbox', { name: /height/i });
      expect(widthInput).toHaveValue('1920');
      expect(heightInput).toHaveValue('1080');
    });

    describe('Dimension Locking', () => {
      test('When dimensions are locked it maintains the original ratio', async () => {
        render(<ImageSettingsModal {...props} />);
        mockImageLoad(1920, 1080);
        const widthInput = await screen.findByRole('textbox', { name: /width/i });
        const heightInput = await screen.findByRole('textbox', { name: /height/i });
        await user.clear(widthInput);
        await user.type(widthInput, '1280');
        expect(heightInput).toHaveValue('720');
        await user.clear(heightInput);
        await user.type(heightInput, '900');
        expect(widthInput).toHaveValue('1600');
      });

      test('When dimensions are locked it maintains the original ratio with percentages', async () => {
        render(<ImageSettingsModal {...props} />);
        mockImageLoad(1920, 1080);
        const widthInput = await screen.findByRole('textbox', { name: /width/i });
        const heightInput = await screen.findByRole('textbox', { name: /height/i });
        await user.clear(widthInput);
        await user.type(widthInput, '75%');
        expect(heightInput).toHaveValue('75%');
        await user.clear(heightInput);
        await user.type(heightInput, '90%');
        expect(widthInput).toHaveValue('90%');
      });

      test('When dimensions are not locked it allows any ratio', async () => {
        render(<ImageSettingsModal {...props} />);
        mockImageLoad(1920, 1080);
        await user.click(await screen.findByRole('button', { name: /unlock dimensions/i }));
        const widthInput = await screen.findByRole('textbox', { name: /width/i });
        const heightInput = await screen.findByRole('textbox', { name: /height/i });
        await user.clear(widthInput);
        await user.type(widthInput, '1280');
        expect(heightInput).toHaveValue('1080');
        await user.clear(heightInput);
        await user.type(heightInput, '900');
        expect(widthInput).toHaveValue('1280');
      });
    });
  });

  describe('Slots', () => {
    test('a widget in the additional settings slot reads and changes the form\'s values', async () => {
      // The example in the slot's README.
      const ShowcaseClassEditor = () => {
        const formik = useFormikContext<{ classList: string[]; }>();
        const { classList } = formik.values;
        const handleChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
          const filteredList = classList.filter((c) => c !== 'showcase');
          const newList = event.target.checked ? [...filteredList, 'showcase'] : filteredList;
          await formik.setFieldValue('classList', newList);
        };
        return (
          <Form.Checkbox checked={classList.includes('showcase')} onChange={handleChange}>
            Showcase Image
          </Form.Checkbox>
        );
      };
      addSlotOperations([{
        slotId: imageAdditionalSettingsSlotId,
        id: 'org.example.widget.showcaseClassEditor',
        op: WidgetOperationTypes.APPEND,
        component: ShowcaseClassEditor,
      }]);
      const saveToEditor = jest.fn();
      render(<ImageSettingsModal {...props} saveToEditor={saveToEditor} />);

      await user.click(screen.getByRole('checkbox', { name: 'Showcase Image' }));
      await user.click(screen.getByRole('button', { name: 'Save' }));

      expect(saveToEditor).toHaveBeenCalledWith(expect.objectContaining({ classList: ['showcase'] }));
    });

    test('a replacement of the form gets all it needs to add a field with its own value and validation', async () => {
      type TitledImageConfig = ImageConfig & { title: string; };
      const processed = jest.fn();
      const TitleField = () => {
        const formik = useFormikContext<TitledImageConfig>();
        return (
          <Form.Control
            aria-label="Title"
            value={formik.values.title}
            onChange={(event) => formik.setFieldValue('title', event.target.value)}
            isInvalid={!!formik.errors.title}
          />
        );
      };
      const TitledImageSettingsForm = (formProps: ImageSettingsModalSlotProps) => (
        <ImageSettingsModalForm<TitledImageConfig>
          {...formProps}
          initialValues={{ ...formProps.initialValues, title: 'A title' }}
          validationSchema={formProps.validationSchema.shape({ title: Yup.string().max(10) })}
          processValues={(values) => {
            processed(values);
            formProps.processValues?.(values);
          }}
        />
      );
      addSlotOperations([
        {
          slotId: imageSettingsModalSlotId,
          id: 'org.example.widget.titledImageSettingsForm',
          op: WidgetOperationTypes.REPLACE,
          relatedId: 'defaultContent',
          component: TitledImageSettingsForm,
        },
        {
          slotId: imageAdditionalSettingsSlotId,
          id: 'org.example.widget.titleField',
          op: WidgetOperationTypes.APPEND,
          component: TitleField,
        },
      ]);
      const saveToEditor = jest.fn();
      render(<ImageSettingsModal {...props} saveToEditor={saveToEditor} />);

      const titleInput = screen.getByRole('textbox', { name: 'Title' });
      expect(titleInput).toHaveValue('A title');
      await user.type(titleInput, ' that is too long');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(saveToEditor).not.toHaveBeenCalled();

      await user.clear(titleInput);
      await user.type(titleInput, 'Short');
      await user.click(screen.getByRole('button', { name: 'Save' }));
      expect(processed).toHaveBeenCalledWith(expect.objectContaining({ title: 'Short', altText: 'AlTTExt' }));
      expect(saveToEditor).toHaveBeenCalledWith(expect.objectContaining({ title: 'Short', altText: 'AlTTExt' }));
    });
  });
});
