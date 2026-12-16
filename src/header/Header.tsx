// FB-TODO(header): Studio header/footer is removed (F7)
import { StudioHeader } from '@edx/frontend-component-header';
import { useIntl } from '@openedx/frontend-base';
import { type Container, useToggle } from '@openedx/paragon';
import { SearchModal } from '../search-modal';

import {
  useContentMenuItems,
  useLibrarySettingsMenuItems,
  useLibraryToolsMenuItems,
  useSettingMenuItems,
  useToolsMenuItems,
} from './hooks';
import { getAuthoringConfig } from '@src/config';
import messages from './messages';

type ContainerPropsType = Omit<React.ComponentProps<typeof Container>, 'children'>;

interface HeaderProps {
  contextId?: string;
  number?: string;
  org?: string;
  title?: string;
  isHiddenMainMenu?: boolean;
  isLibrary?: boolean;
  containerProps?: ContainerPropsType;
  readOnly?: boolean;
}

const Header = ({
  contextId = '',
  org = '',
  number = '',
  title = '',
  isHiddenMainMenu = false,
  isLibrary = false,
  containerProps = {},
  readOnly = false,
}: HeaderProps) => {
  const intl = useIntl();

  const [isShowSearchModalOpen, openSearchModal, closeSearchModal] = useToggle(false);

  const meiliSearchEnabled = [true, 'true'].includes(getAuthoringConfig().MEILISEARCH_ENABLED);

  const contentMenuItems = useContentMenuItems(contextId);
  const settingMenuItems = useSettingMenuItems(contextId);
  const toolsMenuItems = useToolsMenuItems(contextId);
  const libraryToolsMenuItems = useLibraryToolsMenuItems(contextId);
  const libraryToolsSettingsItems = useLibrarySettingsMenuItems(contextId, readOnly);
  let mainMenuDropdowns = !isLibrary ?
    [
      {
        id: `${intl.formatMessage(messages['header.links.content'])}-dropdown-menu`,
        buttonTitle: intl.formatMessage(messages['header.links.content']),
        items: contentMenuItems,
      },
      {
        id: `${intl.formatMessage(messages['header.links.settings'])}-dropdown-menu`,
        buttonTitle: intl.formatMessage(messages['header.links.settings']),
        items: settingMenuItems,
      },
      {
        id: `${intl.formatMessage(messages['header.links.tools'])}-dropdown-menu`,
        buttonTitle: intl.formatMessage(messages['header.links.tools']),
        items: toolsMenuItems,
      },
    ] :
    [{
      id: `${intl.formatMessage(messages['header.links.tools'])}-dropdown-menu`,
      buttonTitle: intl.formatMessage(messages['header.links.tools']),
      items: libraryToolsMenuItems,
    }];

  // Include settings menu only if user is allowed to see them.
  if (isLibrary && libraryToolsSettingsItems.length > 0) {
    mainMenuDropdowns = [
      {
        id: `${intl.formatMessage(messages['header.links.settings'])}-dropdown-menu`,
        buttonTitle: intl.formatMessage(messages['header.links.settings']),
        items: libraryToolsSettingsItems,
      },
      ...mainMenuDropdowns,
    ];
  }

  // Hide dropdowns whose items were all filtered out by permissions.
  mainMenuDropdowns = mainMenuDropdowns.filter((dropdown) => dropdown.items.length > 0);

  const getOutlineLink = () => {
    if (isLibrary) {
      return `/library/${contextId}`;
    }
    return `/course/${contextId}`;
  };

  return (
    <>
      <StudioHeader
        org={org}
        number={number}
        title={title}
        isHiddenMainMenu={isHiddenMainMenu}
        mainMenuDropdowns={mainMenuDropdowns}
        outlineLink={getOutlineLink()}
        searchButtonAction={meiliSearchEnabled ? openSearchModal : undefined}
        containerProps={containerProps}
        // TODO: remove isNewHomePage prop once StudioHeader drops support for it (https://github.com/openedx/frontend-app-authoring/issues/3086)
        isNewHomePage={true}
      />
      {meiliSearchEnabled && (
        <SearchModal
          isOpen={isShowSearchModalOpen}
          courseId={isLibrary ? undefined : contextId}
          onClose={closeSearchModal}
        />
      )}
    </>
  );
};

export default Header;
