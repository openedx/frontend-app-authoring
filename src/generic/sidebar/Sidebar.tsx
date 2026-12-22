import { useIntl } from '@openedx/frontend-base';
import {
  Button,
  Dropdown,
  Icon,
  IconButton,
  IconButtonToggle,
  IconButtonWithTooltip,
  Stack,
  useWindowSize,
} from '@openedx/paragon';
import { ResizableBox } from '@src/generic/resizable/Resizable';
import type { MessageDescriptor } from 'react-intl';

import messages from './messages';
import { CollapsedIcon } from './icons/CollapsedIcon';
import { ExpandedIcon } from './icons/ExpandedIcon';

/** A page as the sidebar's buttons show it: what `SidebarFrame` needs of each page, in order. */
export interface SidebarPageButton {
  /** The page's key: what `currentPageKey` and `setCurrentPageKey` take. */
  key: string;
  icon: React.ComponentType;
  title: MessageDescriptor;
  disabled?: boolean;
  tooltip?: MessageDescriptor;
}

/*
 * Room the panel must leave beside it: the icon rail, the narrowest usable page
 * content, and the page gutters. These match `$sidebar-rail-width`,
 * `$sidebar-min-content-width` and `$sidebar-page-gutters` in `index.scss`, so the
 * widest the panel can be dragged meets its 440px minimum exactly at the width
 * where the layout stacks.
 */
const RESERVED_WIDTH = 74 + 440 + 48; // px

/** Same default as `ResizableBox`, which only applies it when no `maxWidth` is passed. */
const MAX_WINDOW_FRACTION = 0.65;

interface SidebarFrameProps {
  /** The pages, in the order their buttons show. There must be at least one. */
  pages: SidebarPageButton[];
  /** The key of the page to show. A key that names none of `pages` shows the first. */
  currentPageKey: string;
  setCurrentPageKey: (pageKey: string) => void;
  isOpen: boolean;
  toggle: () => void;
  /** The content of the page shown, by its key. */
  renderPage: (pageKey: string) => React.ReactNode;
}

/**
 * The sidebar's frame: the rail of page buttons, and the resizable panel that shows one page under a menu of them all.
 * `SidebarSlotLayout` renders it from the widgets of a slot.
 */
// eslint-disable-next-line react/function-component-definition
export function SidebarFrame({
  pages,
  currentPageKey,
  setCurrentPageKey,
  isOpen,
  toggle,
  renderPage,
}: SidebarFrameProps) {
  const intl = useIntl();

  // currentPageKey may point to a page that isn't currently available (e.g. one hidden by
  // permissions or a stale value coming from the URL). Fall back to the first available page
  // so the sidebar renders instead of crashing on an undefined page.
  const effectivePage = pages.find((page) => page.key === currentPageKey) ?? pages[0];
  const {
    key: effectivePageKey,
    icon: SidebarIcon,
    title,
  } = effectivePage;
  const activeKey = isOpen ? effectivePageKey : undefined;

  // Keep a dragged-wide panel from pushing the rail off-screen as the window narrows.
  const { width: windowWidth } = useWindowSize();
  const maxPanelWidth = windowWidth
    ? Math.min(windowWidth * MAX_WINDOW_FRACTION, windowWidth - RESERVED_WIDTH)
    : undefined;

  /*
   * The rail comes first in the DOM so keyboard focus reaches the collapse and page
   * buttons before the panel. `.sidebar-inner` uses `row-reverse` to keep the panel
   * visually on the left of the rail, and at narrow widths it becomes a plain column
   * with the rail on top, so focus order matches what is displayed at every width.
   */
  return (
    <Stack direction="horizontal" className="sidebar-inner flex-fill overflow-hidden" gap={2}>
      <div className="sidebar-toggle p-1" data-testid="sidebar-toggle">
        <IconButton
          src={isOpen ? ExpandedIcon : CollapsedIcon}
          alt={intl.formatMessage(messages.toggle)}
          onClick={toggle}
          variant="primary"
          className="mb-2"
        />
        <IconButtonToggle
          activeValue={activeKey}
          onChange={setCurrentPageKey}
        >
          {pages.map((page) => {
            const { key } = page;
            const buttonData = {
              value: key,
              src: page.icon,
              alt: intl.formatMessage(page.title),
              className: 'rounded-iconbutton my-2',
              disabled: page.disabled,
            };

            if (page.tooltip) {
              return (
                <IconButtonWithTooltip
                  key={key}
                  {...buttonData}
                  style={{ pointerEvents: 'all' }}
                  tooltipContent={<div>{intl.formatMessage(page.tooltip)}</div>}
                />
              );
            }

            return <IconButton key={key} {...buttonData} />;
          })}
        </IconButtonToggle>
      </div>
      {(isOpen && !!currentPageKey) ?
        (
          <ResizableBox maxWidth={maxPanelWidth}>
            <div className="sidebar-content p-3 bg-white border-right">
              <Dropdown data-testid="sidebar-dropdown">
                <Dropdown.Toggle
                  id="dropdown-toggle-with-iconbutton"
                  as={Button}
                  variant="tertiary"
                  className="x-small text-primary font-weight-bold pl-0"
                >
                  {intl.formatMessage(title)}
                  <Icon src={SidebarIcon} size="xs" className="ml-2" />
                </Dropdown.Toggle>
                <Dropdown.Menu className="mt-1">
                  {pages.map((page) => (
                    <Dropdown.Item
                      key={page.key}
                      onClick={() => setCurrentPageKey(page.key)}
                      disabled={page.disabled}
                    >
                      <Stack direction="horizontal" gap={2}>
                        <Icon src={page.icon} />
                        {intl.formatMessage(page.title)}
                      </Stack>
                    </Dropdown.Item>
                  ))}
                </Dropdown.Menu>
              </Dropdown>
              {renderPage(effectivePageKey)}
            </div>
          </ResizableBox>
        ) :
        <div className="sidebar-collapsed-spacer min-vh-100 border-left" />}
    </Stack>
  );
}
