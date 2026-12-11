import { Alert } from "@patternfly/react-core";
import type { FC } from "react";

import { getRecommendationToolTitle } from "./constants.js";
import type { RecommendationScopedToolProps } from "./scopedRecommendationToolProps.js";
import { ToolLayout } from "./tools/ToolLayout.js";
import type { RecommendationToolId } from "./types.js";

export type RecommendationToolComponent = FC<RecommendationScopedToolProps>;

export interface RecommendationToolsRouterProps
  extends RecommendationScopedToolProps {
  tool: RecommendationToolId;
  tools: Partial<Record<RecommendationToolId, RecommendationToolComponent>>;
}

export const RecommendationToolsRouter: FC<RecommendationToolsRouterProps> = ({
  tool,
  tools,
  onBack,
  scopeLabel,
  filterExpression,
}) => {
  const Component = tools[tool];
  if (Component) {
    return (
      <Component
        onBack={onBack}
        scopeLabel={scopeLabel}
        filterExpression={filterExpression}
      />
    );
  }

  return (
    <ToolLayout title={getRecommendationToolTitle(tool)} onBack={onBack}>
      <Alert variant="info" title="Not available yet" isInline>
        This recommendation tool is not available in this release.
      </Alert>
    </ToolLayout>
  );
};

RecommendationToolsRouter.displayName = "RecommendationToolsRouter";
