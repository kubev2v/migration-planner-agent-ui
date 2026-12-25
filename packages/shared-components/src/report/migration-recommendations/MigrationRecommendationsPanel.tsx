import { type FC, useCallback, useEffect, useState } from "react";
import { MigrationRecommendationsView } from "./MigrationRecommendationsView.js";
import {
  type RecommendationToolComponent,
  RecommendationToolsRouter,
} from "./RecommendationToolsRouter.js";
import type { RecommendationToolId } from "./types.js";

export interface MigrationRecommendationsPanelProps {
  selectedTool: RecommendationToolId | null;
  onSelectTool: (toolId: RecommendationToolId) => void;
  onBack: () => void;
  isAggregateView: boolean;
  areToolsDisabled?: boolean;
  scopeLabel: string;
  /** Included in tool remount keys when inventory is re-collected. */
  collectionId?: string;
  filterExpression: string | undefined;
  enabledToolIds: RecommendationToolId[];
  tools: Partial<Record<RecommendationToolId, RecommendationToolComponent>>;
}

export const MigrationRecommendationsPanel: FC<
  MigrationRecommendationsPanelProps
> = ({
  selectedTool,
  onSelectTool,
  onBack,
  isAggregateView,
  areToolsDisabled = false,
  scopeLabel,
  collectionId,
  filterExpression,
  enabledToolIds,
  tools,
}) => {
  const [pendingTool, setPendingTool] = useState<RecommendationToolId | null>(
    null,
  );

  useEffect(() => {
    if (selectedTool) {
      setPendingTool(null);
    }
  }, [selectedTool]);

  const handleSelectTool = useCallback(
    (toolId: RecommendationToolId) => {
      setPendingTool(toolId);
      onSelectTool(toolId);
    },
    [onSelectTool],
  );

  const handleBack = useCallback(() => {
    setPendingTool(null);
    onBack();
  }, [onBack]);

  const activeTool = selectedTool ?? pendingTool;

  return (
    <MigrationRecommendationsView
      selectedTool={activeTool}
      onSelectTool={handleSelectTool}
      isAggregateView={isAggregateView}
      areToolsDisabled={areToolsDisabled}
      enabledToolIds={enabledToolIds}
      renderSelectedTool={(tool) => (
        <RecommendationToolsRouter
          key={`${collectionId ?? "none"}-${scopeLabel}-${tool}-${filterExpression ?? ""}`}
          tool={tool}
          tools={tools}
          onBack={handleBack}
          scopeLabel={scopeLabel}
          filterExpression={filterExpression}
        />
      )}
    />
  );
};

MigrationRecommendationsPanel.displayName = "MigrationRecommendationsPanel";
