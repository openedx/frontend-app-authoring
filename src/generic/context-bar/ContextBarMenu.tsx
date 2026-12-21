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
 * The menu slot's layout: a dropdown styled like the shell header's menus, holding the slot's widgets. Renders nothing
 * when the slot has no widgets, built-in or added.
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
  /** The built-in items, in order, used as the slot's default content. Can be empty. */
  items: ContextBarMenuItem[];
  /** The props the slot's widgets receive: `{ courseId }`, `{ libraryId }`. */
  slotProps: Record<string, unknown>;
}

/**
 * One of the bar's menus. Each menu has its own slot, with the built-in items as default content, so a plugin can add
 * items. The menu is hidden when it has no items at all.
 *
 * Built-in items use the shell's `LinkMenuItem`, so they look like the header's menu items. An Authoring page gets a
 * router link, and anything else gets a plain anchor.
 */
const ContextBarMenu = ({
  slotId,
  toggleId,
  label,
  items,
  slotProps,
}: ContextBarMenuProps) => (
  <Slot id={slotId} {...slotProps} layout={<MenuDropdown toggleId={toggleId} label={label} />}>
    {/* Slot counts even an empty list as a widget, which would keep an empty dropdown showing. */}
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
