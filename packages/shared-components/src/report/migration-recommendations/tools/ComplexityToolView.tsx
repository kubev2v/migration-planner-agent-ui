import type { FC } from "react";

import { getRecommendationToolTitle } from "../constants.js";
import type { RecommendationScopedToolProps } from "../scopedRecommendationToolProps.js";
import { ComplexityResult } from "./complexity/ComplexityResult.js";
import type {
  MigrationComplexityResponseLike,
  MigrationEstimationByComplexityResponseLike,
} from "./complexity/complexityTypes.js";
import { MigrationComplexityHelpPopover } from "./complexity/MigrationComplexityHelpPopover.js";
import { ToolLayout } from "./ToolLayout.js";

export interface ComplexityToolViewModelState {
  complexityEstimation: MigrationComplexityResponseLike | null;
  isCalculatingComplexity: boolean;
  complexityError: Error | null;
  estimationByComplexity: MigrationEstimationByComplexityResponseLike | null;
  isLoadingEstimationByComplexity: boolean;
  estimationByComplexityError: Error | null;
}

export type ComplexityToolViewProps = RecommendationScopedToolProps &
  ComplexityToolViewModelState;

export const ComplexityToolView: FC<ComplexityToolViewProps> = ({
  onBack,
  scopeLabel,
  complexityEstimation,
  isCalculatingComplexity,
  complexityError,
  estimationByComplexity,
  isLoadingEstimationByComplexity,
  estimationByComplexityError,
}) => (
  <ToolLayout
    title={getRecommendationToolTitle("complexity")}
    help={<MigrationComplexityHelpPopover />}
    onBack={onBack}
  >
    <ComplexityResult
      clusterName={scopeLabel}
      complexityOutput={complexityEstimation}
      isLoading={isCalculatingComplexity}
      error={complexityError}
      estimationByComplexity={estimationByComplexity}
      isLoadingEstimationByComplexity={isLoadingEstimationByComplexity}
      estimationByComplexityError={estimationByComplexityError}
    />
  </ToolLayout>
);

ComplexityToolView.displayName = "ComplexityToolView";
