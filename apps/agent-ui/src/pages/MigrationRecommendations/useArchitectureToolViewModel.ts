import {
  type ClusterRequirementsResponseLike,
  DEFAULT_FORM_VALUES,
  type SizingFormValues,
} from "@openshift-migration-advisor/shared-components";
import { useCallback, useEffect, useRef, useState } from "react";
import { getAgentApiClient } from "../../api/agentApiClient";
import { sizingFormValuesToClusterRequirementsRequest } from "./sizingFormToRequest";

export interface ArchitectureToolViewModel {
  formValues: SizingFormValues;
  setFormValues: (values: SizingFormValues) => void;
  sizerOutput: ClusterRequirementsResponseLike | null;
  isCalculating: boolean;
  calculationError: Error | null;
  calculate: () => Promise<void>;
}

export function useArchitectureToolViewModel(
  filterExpression: string | undefined,
): ArchitectureToolViewModel {
  const [formValues, setFormValues] =
    useState<SizingFormValues>(DEFAULT_FORM_VALUES);
  const [sizerOutput, setSizerOutput] =
    useState<ClusterRequirementsResponseLike | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [calculationError, setCalculationError] = useState<Error | null>(null);
  const requestRef = useRef(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset when scope changes
  useEffect(() => {
    requestRef.current += 1;
    setSizerOutput(null);
    setCalculationError(null);
    setIsCalculating(false);
  }, [filterExpression]);

  const calculate = useCallback(async () => {
    const requestId = ++requestRef.current;
    setIsCalculating(true);
    setCalculationError(null);

    try {
      const result = await getAgentApiClient().calculateClusterRequirements({
        clusterRequirementsRequest:
          sizingFormValuesToClusterRequirementsRequest(
            formValues,
            filterExpression,
          ),
      });
      if (requestId === requestRef.current) {
        setSizerOutput(result);
      }
    } catch (err) {
      if (requestId === requestRef.current) {
        setCalculationError(
          err instanceof Error ? err : new Error("Request failed"),
        );
        setSizerOutput(null);
      }
    } finally {
      if (requestId === requestRef.current) {
        setIsCalculating(false);
      }
    }
  }, [filterExpression, formValues]);

  return {
    formValues,
    setFormValues,
    sizerOutput,
    isCalculating,
    calculationError,
    calculate,
  };
}
