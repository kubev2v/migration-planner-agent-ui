import {
  ComplexityToolView,
  MigrationTimelineToolView,
  type RecommendationScopedToolProps,
  type RecommendationToolComponent,
  type RecommendationToolId,
  TimeEstimationToolView,
} from "@openshift-migration-advisor/shared-components";
import type { FC } from "react";
import { useComplexityToolViewModel } from "./useComplexityToolViewModel";
import { useTimeEstimationToolViewModel } from "./useTimeEstimationToolViewModel";
import { useTimelineViewModel } from "./useTimelineViewModel";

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

const ConnectedMigrationTimelineToolView: FC<RecommendationScopedToolProps> = (
  props,
) => {
  const { vmCount, isLoading, isError } = useTimelineViewModel(
    props.filterExpression,
  );
  return (
    <MigrationTimelineToolView
      {...props}
      vmCount={vmCount}
      isLoading={isLoading}
      isError={isError}
    />
  );
};

export const RECOMMENDATION_TOOLS: Partial<
  Record<RecommendationToolId, RecommendationToolComponent>
> = {
  complexity: ConnectedComplexityToolView,
  "time-estimation": ConnectedTimeEstimationToolView,
  timeline: ConnectedMigrationTimelineToolView,
};
