import {
  ArchitectureToolView,
  ComplexityToolView,
  type RecommendationScopedToolProps,
  type RecommendationToolComponent,
  type RecommendationToolId,
  TimeEstimationToolView,
} from "@openshift-migration-advisor/shared-components";
import type { FC } from "react";
import { useArchitectureToolViewModel } from "./useArchitectureToolViewModel";
import { useComplexityToolViewModel } from "./useComplexityToolViewModel";
import { useTimeEstimationToolViewModel } from "./useTimeEstimationToolViewModel";

const ConnectedArchitectureToolView: FC<RecommendationScopedToolProps> = (
  props,
) => {
  const vm = useArchitectureToolViewModel(props.filterExpression);
  return <ArchitectureToolView {...props} {...vm} />;
};

const ConnectedComplexityToolView: FC<RecommendationScopedToolProps> = (
  props,
) => {
  const vm = useComplexityToolViewModel(props.filterExpression);
  return <ComplexityToolView {...props} {...vm} />;
};

const ConnectedTimeEstimationToolView: FC<RecommendationScopedToolProps> = (
  props,
) => {
  const vm = useTimeEstimationToolViewModel(props.filterExpression);
  return <TimeEstimationToolView {...props} {...vm} />;
};

export const RECOMMENDATION_TOOLS: Partial<
  Record<RecommendationToolId, RecommendationToolComponent>
> = {
  architecture: ConnectedArchitectureToolView,
  complexity: ConnectedComplexityToolView,
  "time-estimation": ConnectedTimeEstimationToolView,
};
