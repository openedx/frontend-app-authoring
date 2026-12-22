import React from 'react';

import { Row, Stack } from '@openedx/paragon';

import { AdvanceProblemKeys, ProblemTypeKeys } from '@src/editors/data/constants/problem';
import { AdvancedProblemType, isAdvancedProblemType, ProblemType } from '../../data/constants';
import ProblemTypeSelect from './content/ProblemTypeSelect';
import Preview from './content/Preview';
import AdvanceTypeSelect from './content/AdvanceTypeSelect';
import SelectTypeWrapper from './SelectTypeWrapper';
import * as hooks from './hooks';

interface Props {
  onCancel: () => void;
  openAdvanced?: boolean;
}

const SelectTypeModal: React.FC<Props> = ({
  onCancel,
  openAdvanced = false,
}) => {
  const [selected, setSelected] = React.useState<ProblemType | AdvancedProblemType>(
    openAdvanced ? AdvanceProblemKeys.BLANK : ProblemTypeKeys.SINGLESELECT,
  );
  hooks.useArrowNav(selected, setSelected);

  return (
    <SelectTypeWrapper onCancel={onCancel} selected={selected}>
      <Row className="justify-content-center">
        {(!isAdvancedProblemType(selected)) ?
          (
            <Stack direction="horizontal" gap={4} className="flex-wrap mb-6">
              <ProblemTypeSelect selected={selected} setSelected={setSelected} />
              <Preview problemType={selected} />
            </Stack>
          ) :
          <AdvanceTypeSelect selected={selected} setSelected={setSelected} />}
      </Row>
    </SelectTypeWrapper>
  );
};

export default SelectTypeModal;
