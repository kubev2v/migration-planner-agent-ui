import {
  scopeSelectionExpression,
  type VMFilters,
} from "../VirtualMachinesOverview/components/VirtualMachinesTab/vmFilters";

/** VM filter for recommendation APIs aligned with report vCenter + cluster scope. */
export function buildRecommendationScopeExpression(
  vcenterId: string | undefined,
  clusterId: string | undefined,
): string | undefined {
  return scopeSelectionExpression(vcenterId, clusterId);
}

/** Re-export for tests that document inventory scope without VM table filters. */
export type { VMFilters };
