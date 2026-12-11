import { Tooltip } from "@patternfly/react-core";
import type React from "react";
import type { CSSProperties } from "react";

const EMPTY_VALUE = "–";

export type VmVSphereAnnotationDisplayProps = {
  annotation?: string;
  /** Detail view preserves line breaks; table view truncates with a tooltip. */
  variant?: "detail" | "table";
  style?: CSSProperties;
};

export const VmVSphereAnnotationDisplay: React.FC<
  VmVSphereAnnotationDisplayProps
> = ({ annotation, variant = "detail", style }) => {
  if (!annotation) {
    return <>{EMPTY_VALUE}</>;
  }

  if (variant === "table") {
    return (
      <Tooltip content={annotation}>
        <span>{annotation}</span>
      </Tooltip>
    );
  }

  return (
    <p
      style={{
        marginTop: "0.5rem",
        marginBottom: 0,
        whiteSpace: "pre-wrap",
        ...style,
      }}
    >
      {annotation}
    </p>
  );
};
