import { initializeMocks, render, screen } from '@src/testUtils';

import { ComponentPickerProvider } from '@src/library-authoring/common/context/ComponentPickerContext';
import { LibraryPageRow } from '.';

describe('<LibraryPageRow />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('is capped at the width of the site header on a library page', () => {
    render(
      <LibraryPageRow>
        <span>page</span>
      </LibraryPageRow>,
    );

    expect(screen.getByText('page').parentElement).toHaveClass('container-mw-xl');
  });

  it('can be the main landmark of the page', () => {
    render(
      <LibraryPageRow as="main">
        <span>page</span>
      </LibraryPageRow>,
    );

    expect(screen.getByRole('main')).toHaveClass('container-mw-xl');
  });

  it('is not capped in the component picker, which has no header', () => {
    render(
      <ComponentPickerProvider componentPickerMode="single" onComponentSelected={jest.fn()}>
        <LibraryPageRow>
          <span>page</span>
        </LibraryPageRow>
      </ComponentPickerProvider>,
    );

    expect(screen.getByText('page').parentElement).not.toHaveClass('container-mw-xl');
  });
});
