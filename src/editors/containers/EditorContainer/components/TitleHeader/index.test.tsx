import React from 'react';
import userEvent from '@testing-library/user-event';
import { getSiteConfig } from '@openedx/frontend-base';
import {
  screen,
  initializeMocks,
  fireEvent,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import { useBlockTitle, useEditorBlock } from '@src/editors/data/apiHooks';

import TitleHeader from '.';

const studioBaseUrl = () => getSiteConfig().cmsBaseUrl;
const blockId = 'block-v1:Org+COURSE+RUN+type@html+block@test-block';
const blockUrl = `${studioBaseUrl()}/xblock/${blockId}`;

type HeaderProps = Partial<React.ComponentProps<typeof TitleHeader>>;

/**
 * The header as EditorContainer shows it: initialized once the block has loaded (unless a test says otherwise),
 * next to the title a save would send, so tests can see what the header committed.
 */
const Harness = (props: HeaderProps) => {
  const { isSuccess } = useEditorBlock();
  return (
    <>
      <TitleHeader isInitialized={isSuccess} {...props} />
      <div data-testid="title-to-save">{`To save: ${useBlockTitle() ?? '(none)'}`}</div>
    </>
  );
};

const renderHeader = (props: HeaderProps = {}, options: Parameters<typeof editorRender>[1] = {}) =>
  editorRender(<Harness {...props} />, { blockId, blockType: 'html', ...options });

describe('TitleHeader', () => {
  let axiosMock;

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
    axiosMock.onGet(blockUrl).reply(200, { display_name: 'Saved title', data: '', metadata: {} });
  });

  it('shows a loading message until the editor is initialized', () => {
    renderHeader({ isInitialized: false });
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit Title' })).not.toBeInTheDocument();
  });

  it('shows the saved title', async () => {
    renderHeader();
    expect(await screen.findByText('Saved title')).toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Title' })).toBeInTheDocument();
  });

  it.each([
    ['html', 'Text'],
    ['problem', 'Problem'],
  ])('names a new %s block after its type', (blockType, expected) => {
    renderHeader({ isInitialized: true }, { blockId: '', blockType });
    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it('commits an edited title when the field loses focus', async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(await screen.findByRole('button', { name: 'Edit Title' }));
    const field = screen.getByRole('textbox');
    expect(field).toHaveDisplayValue('Saved title');

    await user.clear(field);
    await user.type(field, 'New title');
    expect(screen.getByTestId('title-to-save')).toHaveTextContent('Saved title');
    fireEvent.blur(field);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('New title')).toBeInTheDocument();
    expect(screen.getByTestId('title-to-save')).toHaveTextContent('New title');
  });

  it('keeps the title when the edit is cancelled', async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(await screen.findByRole('button', { name: 'Edit Title' }));
    await user.type(screen.getByRole('textbox'), ' changed');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Saved title')).toBeInTheDocument();
    expect(screen.getByTestId('title-to-save')).toHaveTextContent('Saved title');
  });

  it('does not commit an empty title', async () => {
    const user = userEvent.setup();
    renderHeader();
    await user.click(await screen.findByRole('button', { name: 'Edit Title' }));
    const field = screen.getByRole('textbox');
    await user.clear(field);
    fireEvent.blur(field);

    expect(screen.getByText('Saved title')).toBeInTheDocument();
    expect(screen.getByTestId('title-to-save')).toHaveTextContent('Saved title');
  });

  it('disables the edit button while editing is locked', async () => {
    renderHeader({ isEditDisabled: true });
    expect(await screen.findByText('Saved title')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Title' })).toBeDisabled();
  });

  it('shows the plain title, not the input, when locked mid-edit', async () => {
    const user = userEvent.setup();
    const { rerender } = renderHeader();
    await user.click(await screen.findByRole('button', { name: 'Edit Title' }));
    expect(screen.getByRole('textbox')).toBeInTheDocument();

    rerender(<Harness isEditDisabled />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Saved title')).toBeInTheDocument();
  });
});
