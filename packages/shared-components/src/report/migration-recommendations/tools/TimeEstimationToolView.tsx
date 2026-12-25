import { Alert } from "@patternfly/react-core";
import type { FC } from "react";
import { useCallback, useEffect, useState } from "react";
import { RecommendationResultsExportSurface } from "../../recommendationPdfExport.js";
import { canCopyToClipboard, copyToClipboard } from "../clipboard.js";
import { getRecommendationToolTitle } from "../constants.js";
import type { RecommendationScopedToolProps } from "../scopedRecommendationToolProps.js";
import {
  type RecommendationPhase,
  RecommendationTemplate,
} from "./RecommendationTemplate.js";
import { RecommendationToolActions } from "./RecommendationToolActions.js";
import { ToolLayout } from "./ToolLayout.js";
import type { MigrationEstimationResponseLike } from "./time-estimation/migrationEstimationResponseLike.js";
import { TimeEstimationForm } from "./time-estimation/TimeEstimationForm.js";
import {
  generateTimeEstimationPlainText,
  TimeEstimationResult,
} from "./time-estimation/TimeEstimationResult.js";
import type { EstimationFormValues } from "./time-estimation/timeEstimationFormTypes.js";

export interface TimeEstimationToolViewModelState {
  estimationFormValues: EstimationFormValues;
  setEstimationFormValues: (values: EstimationFormValues) => void;
  migrationEstimation: MigrationEstimationResponseLike | null;
  isCalculatingEstimation: boolean;
  estimationError: Error | null;
  calculateEstimation: () => Promise<void>;
}

export type TimeEstimationToolViewProps = RecommendationScopedToolProps &
  TimeEstimationToolViewModelState;

export const TimeEstimationToolView: FC<TimeEstimationToolViewProps> = ({
  onBack,
  scopeLabel,
  estimationFormValues,
  setEstimationFormValues,
  migrationEstimation,
  isCalculatingEstimation,
  estimationError,
  calculateEstimation,
}) => {
  const [phase, setPhase] = useState<RecommendationPhase>("form");
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    if (!migrationEstimation) {
      setCopyError(null);
    }
  }, [migrationEstimation]);

  const handleCalculate = useCallback(() => {
    void calculateEstimation();
  }, [calculateEstimation]);

  const handleEdit = useCallback(() => {
    setPhase("form");
  }, []);

  const handleCopy = useCallback(() => {
    if (!migrationEstimation) return;
    setCopyError(null);
    void copyToClipboard(
      generateTimeEstimationPlainText(migrationEstimation),
    ).catch((err: unknown) => {
      setCopyError(
        err instanceof Error ? err.message : "Failed to copy to clipboard",
      );
    });
  }, [migrationEstimation]);

  return (
    <ToolLayout
      title={getRecommendationToolTitle("time-estimation")}
      onBack={onBack}
      actions={
        phase === "results" ? (
          <RecommendationToolActions
            isReadOnly={false}
            isEditDisabled={isCalculatingEstimation}
            onEdit={handleEdit}
            canCopy={canCopyToClipboard() && Boolean(migrationEstimation)}
            onCopy={handleCopy}
          />
        ) : undefined
      }
    >
      {copyError ? (
        <Alert variant="danger" title="Copy failed" isInline>
          {copyError}
        </Alert>
      ) : null}
      <RecommendationTemplate
        id="time-estimation"
        preferencesContent={
          <TimeEstimationForm
            values={estimationFormValues}
            onChange={setEstimationFormValues}
          />
        }
        resultsContent={
          <RecommendationResultsExportSurface
            toolId="time-estimation"
            ready={phase === "results" && Boolean(migrationEstimation)}
          >
            <TimeEstimationResult
              clusterName={scopeLabel}
              estimationOutput={migrationEstimation}
              isLoading={isCalculatingEstimation}
              error={estimationError}
            />
          </RecommendationResultsExportSurface>
        }
        onGenerate={handleCalculate}
        isLoading={isCalculatingEstimation}
        generateButtonText="Calculate"
        showAlert={false}
        phase={phase}
        onPhaseChange={setPhase}
      />
    </ToolLayout>
  );
};

TimeEstimationToolView.displayName = "TimeEstimationToolView";
