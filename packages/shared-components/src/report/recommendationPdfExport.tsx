import type { FC, ReactNode } from "react";
import { ChartExportSurface } from "./ChartExportSurface.js";
import { getRecommendationToolTitle } from "./migration-recommendations/constants.js";
import type { RecommendationToolId } from "./migration-recommendations/types.js";

export const RECOMMENDATION_PDF_CHART_IDS = {
  architecture: "migration-architecture-results",
  complexity: "migration-complexity-results",
  "time-estimation": "migration-time-estimation-results",
  timeline: "migration-timeline-chart",
} as const satisfies Partial<Record<RecommendationToolId, string>>;

export const MIGRATION_RECOMMENDATION_PDF_EXPORT_NOTE =
  "You can export this section only after you open the tool, run Calculate, and results are displayed.";

export const RecommendationResultsExportSurface: FC<{
  toolId: keyof typeof RECOMMENDATION_PDF_CHART_IDS;
  ready: boolean;
  children: ReactNode;
}> = ({ toolId, ready, children }) => {
  const chartId = RECOMMENDATION_PDF_CHART_IDS[toolId];
  if (!ready || !chartId) {
    return <>{children}</>;
  }
  return (
    <ChartExportSurface id={chartId} title={getRecommendationToolTitle(toolId)}>
      {children}
    </ChartExportSurface>
  );
};

RecommendationResultsExportSurface.displayName =
  "RecommendationResultsExportSurface";
