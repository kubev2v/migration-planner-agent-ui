import { Label, LabelGroup } from "@patternfly/react-core";
import type React from "react";
import type { CSSProperties } from "react";

const EMPTY_VALUE = "–";

export type VmVSphereTagsLabelGroupProps = {
  tags: string[];
  numLabels?: number;
  style?: CSSProperties;
};

export const VmVSphereTagsLabelGroup: React.FC<
  VmVSphereTagsLabelGroupProps
> = ({ tags, numLabels = 5, style }) => {
  if (tags.length === 0) {
    return <>{EMPTY_VALUE}</>;
  }

  return (
    <LabelGroup numLabels={numLabels} style={style}>
      {tags.map((tag) => (
        <Label key={tag} isCompact>
          {tag}
        </Label>
      ))}
    </LabelGroup>
  );
};
