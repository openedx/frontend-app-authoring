import React from 'react';

import { Link } from 'react-router-dom';
import { Hyperlink } from '@openedx/paragon';
import { getAuthoringPath } from '@src/paths';

interface HelpSidebarLinkProps {
  as?: React.ElementType;
  isNewPage?: boolean;
  /** An Authoring page's path, with or without Authoring's root path in front, or a full URL. */
  pathToPage: string;
  title: string;
}

const HelpSidebarLink = ({
  as = 'li',
  isNewPage = true,
  pathToPage,
  title,
}: HelpSidebarLinkProps) => {
  const TagElement = as;
  if (isNewPage) {
    return (
      <TagElement className="sidebar-link">
        <Link to={getAuthoringPath(pathToPage)}>
          {title}
        </Link>
      </TagElement>
    );
  }

  return (
    <TagElement className="sidebar-link">
      <Hyperlink
        destination={pathToPage}
        target="_blank"
        showLaunchIcon={false}
      >
        {title}
      </Hyperlink>
    </TagElement>
  );
};

export default HelpSidebarLink;
