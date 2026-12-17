import PropTypes from 'prop-types';
import { Icon, Dropdown } from '@openedx/paragon';
import { Check } from '@openedx/paragon/icons';

/** A dropdown menu of filters. The caller holds which item is selected. */
const CoursesFilterMenu = ({
  id: idProp,
  menuItems,
  onItemMenuSelected,
  selectedValue,
}) => {
  const selectedItem = menuItems.find((item) => item.value === selectedValue);

  return (
    <Dropdown id={`dropdown-toggle-${idProp}`}>
      <Dropdown.Toggle
        alt="dropdown-toggle-menu-items"
        id={idProp}
        variant="none"
        className="dropdown-toggle-menu-items"
        data-testid={idProp}
      >
        {selectedItem?.name}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {menuItems.map(({ id, name, value }) => (
          <Dropdown.Item
            key={id}
            onClick={() => onItemMenuSelected(value)}
            data-testid={`item-menu-${id}`}
          >
            {name} {value === selectedValue && <Icon src={Check} className="ml-2" data-testid="menu-item-icon" />}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
};

CoursesFilterMenu.defaultProps = {
  selectedValue: undefined,
  menuItems: [],
};

CoursesFilterMenu.propTypes = {
  onItemMenuSelected: PropTypes.func.isRequired,
  selectedValue: PropTypes.string,
  id: PropTypes.string.isRequired,
  menuItems: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      value: PropTypes.string.isRequired,
    }),
  ),
};

export default CoursesFilterMenu;
