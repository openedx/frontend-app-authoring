import { Link } from 'react-router-dom';
import { Button } from '@openedx/paragon';
import { getAuthoringPath } from '@src/paths';

interface TitleLinkProps {
  title: string;
  /** An Authoring page's path, under the root path or not. */
  titleLink: string;
  namePrefix: string;
  prefixIcon?: React.ReactNode;
}

const TitleLink = ({
  title,
  titleLink,
  namePrefix,
  prefixIcon,
}: TitleLinkProps) => (
  <>
    <div className="mr-2">
      {prefixIcon}
    </div>
    <Button
      as={Link}
      variant="tertiary"
      data-testid={`${namePrefix}-card-header__title-link`}
      className="item-card-header__title-btn align-items-end"
      to={getAuthoringPath(titleLink)}
      title={title}
    >
      <span className={`${namePrefix}-card-title truncate-1-line mb-0 text-left`}>
        {title}
      </span>
    </Button>
  </>
);

export default TitleLink;
