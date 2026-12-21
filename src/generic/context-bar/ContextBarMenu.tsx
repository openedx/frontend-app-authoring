import type { HTMLAttributeAnchorTarget, ReactElement, ReactNode } from 'react';
import { LinkMenuItem, Slot, useWidgets } from '@openedx/frontend-base';
import { NavDropdown } from '@openedx/paragon';

/** A built-in menu item: what the menu hooks return. */
export interface ContextBarMenuItem {
  /** A router path for an Authoring page (rendered as a router link), a full URL otherwise. */
  href: string;
  title: string | ReactElement;
  target?: HTMLAttributeAnchorTarget;
}

interface MenuDropdownProps {
  toggleId: string;
  label: ReactNode;
}

/**
 * The menu slot's layout: a dropdown in the shell header's style, holding the slot's widgets. Renders nothing when the
 * slot has no widgets: no built-in items and none added.
 */
const MenuDropdown = ({ toggleId, label }: MenuDropdownProps) => {
  const widgets = useWidgets();
  if (widgets.length === 0) {
    return null;
  }
  return (
    <NavDropdown id={toggleId} title={label}>
      {widgets}
    </NavDropdown>
  );
};

export interface ContextBarMenuProps {
  /** The slot holding the menu's items. */
  slotId: string;
  /** The toggle's `id`, a stable hook for tests and styles. */
  toggleId: string;
  label: ReactNode;
  /** The built-in items, in order. They are the slot's default content, if there is any. */
  items: ContextBarMenuItem[];
  /** The props the slot's widgets receive: `{ courseId }`, `{ libraryId }`. */
  slotProps: Record<string, unknown>;
}

/**
 * One of the bar's menus. Its items are the default content of a slot of its own, so a plugin can add an item, and
 * the menu is not shown when it has no items at all.
 *
 * Items are the shell's own menu links, so they look like the header's: a router link for an Authoring page, a plain
 * anchor otherwise.
 */
const ContextBarMenu = ({
  slotId,
  toggleId,
  label,
  items,
  slotProps,
}: ContextBarMenuProps) => (
  <Slot id={slotId} {...slotProps} layout={<MenuDropdown toggleId={toggleId} label={label} />}>
    {/* No items, no default content: an empty default content would still count as a widget. */}
    {items.length > 0 ?
      items.map((item) => (
        <LinkMenuItem
          key={item.href}
          variant="navDropdownItem"
          url={item.href}
          label={item.title}
          target={item.target}
        />
      )) :
      undefined}
  </Slot>
);

export default ContextBarMenu;
