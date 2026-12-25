import type { FC } from "react";
import { useMemo, useState } from "react";
import { RecommendationResultsExportSurface } from "../../recommendationPdfExport.js";
import { getRecommendationToolTitle } from "../constants.js";
import type { RecommendationScopedToolProps } from "../scopedRecommendationToolProps.js";
import type { ClusterRequirementsResponseLike } from "./architecture/clusterRequirementsResponseLike.js";
import { SizingInputForm } from "./architecture/SizingInputForm.js";
import { SizingResult } from "./architecture/SizingResult.js";
import {
  isControlPlaneOnlyClusterMode,
  type SizingFormValues,
} from "./architecture/sizingFormTypes.js";
import {
  type RecommendationPhase,
  RecommendationTemplate,
} from "./RecommendationTemplate.js";
import { ToolLayout } from "./ToolLayout.js";

export interface ArchitectureToolViewModelState {
  formValues: SizingFormValues;
  setFormValues: (values: SizingFormValues) => void;
  sizerOutput: ClusterRequirementsResponseLike | null;
  isCalculating: boolean;
  calculationError: Error | null;
  calculate: () => Promise<void>;
}

export type ArchitectureToolViewProps = RecommendationScopedToolProps &
  ArchitectureToolViewModelState;

export const ArchitectureToolView: FC<ArchitectureToolViewProps> = ({
  onBack,
  scopeLabel,
  formValues,
  setFormValues,
  sizerOutput,
  isCalculating,
  calculationError,
  calculate,
}) => {
  const [phase, setPhase] = useState<RecommendationPhase>("form");

  const isControlPlaneOnly = isControlPlaneOnlyClusterMode(
    formValues.clusterMode,
  );
  const isHostedControlPlane =
    formValues.clusterMode === "hosted-control-plane";

  const showWorkerNode = !isControlPlaneOnly && !isHostedControlPlane;
  const showControlPlane = !isHostedControlPlane;
  const showControlPlaneScheduling =
    !isControlPlaneOnly && !isHostedControlPlane;
  const showSmt = showWorkerNode;

  const formSection = useMemo(
    () => (
      <SizingInputForm
        values={formValues}
        onChange={setFormValues}
        showWorkerNode={showWorkerNode}
        showControlPlane={showControlPlane}
        showControlPlaneScheduling={showControlPlaneScheduling}
        showSmt={showSmt}
        useStackedLayout
      />
    ),
    [
      formValues,
      setFormValues,
      showControlPlane,
      showControlPlaneScheduling,
      showSmt,
      showWorkerNode,
    ],
  );

  return (
    <ToolLayout
      title={getRecommendationToolTitle("architecture")}
      onBack={onBack}
    >
      <RecommendationTemplate
        id="architecture"
        preferencesContent={formSection}
        resultsContent={
          <RecommendationResultsExportSurface
            toolId="architecture"
            ready={phase === "results" && Boolean(sizerOutput)}
          >
            <SizingResult
              clusterName={scopeLabel}
              formValues={formValues}
              sizerOutput={sizerOutput}
              isLoading={isCalculating}
              error={calculationError}
            />
          </RecommendationResultsExportSurface>
        }
        onGenerate={() => void calculate()}
        isLoading={isCalculating}
        generateButtonText="Calculate"
        phase={phase}
        onPhaseChange={setPhase}
      />
    </ToolLayout>
  );
};

ArchitectureToolView.displayName = "ArchitectureToolView";
