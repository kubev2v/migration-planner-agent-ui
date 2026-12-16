import type {
  RuleEvidenceConditionResult,
  RuleEvidenceResult,
  VmRuleEvaluationSummary,
  VmRuleEvidenceCondition,
  VmRuleEvidenceRule,
} from "./appliancesApi";

export function getVmRuleEvidenceResultLabel(
  result: RuleEvidenceResult,
): string {
  switch (result) {
    case "matched":
      return "Matched";
    case "did_not_match":
      return "Did not match";
    case "data_unavailable":
      return "Could not evaluate";
    case "skipped":
      return "Skipped";
    default:
      return result;
  }
}

export type RuleEvaluationFilter =
  | "all"
  | "matched"
  | "did_not_match"
  | "data_unavailable"
  | "skipped";

/** Result filter options for the VM detection details drawer (rule-evidences). */
export const RULE_EVALUATION_FILTER_OPTIONS: {
  value: RuleEvaluationFilter;
  label: string;
}[] = [
  { value: "all", label: "All results" },
  { value: "did_not_match", label: "Did not match" },
  { value: "data_unavailable", label: "Could not evaluate" },
  { value: "skipped", label: "Skipped" },
];

/** Includes **Matched** for the appliance VM detection details drawer. */
export const VM_DETECTION_DETAILS_FILTER_OPTIONS: {
  value: RuleEvaluationFilter;
  label: string;
}[] = [
  ...RULE_EVALUATION_FILTER_OPTIONS,
  { value: "matched", label: "Matched" },
];

const RULE_EVALUATION_FILTER_LABEL: Record<RuleEvaluationFilter, string> = {
  all: "All results",
  did_not_match: "Did not match",
  data_unavailable: "Could not evaluate",
  skipped: "Skipped",
  matched: "Matched",
};

export function getRuleEvaluationFilterLabel(
  filter: RuleEvaluationFilter,
): string {
  return RULE_EVALUATION_FILTER_LABEL[filter];
}

export type UnmatchedListEvaluationFilter =
  | "all"
  | "did_not_match"
  | "missing_data";

export const UNMATCHED_VM_EVALUATION_FILTER_OPTIONS: {
  value: UnmatchedListEvaluationFilter;
  label: string;
}[] = [
  { value: "all", label: "All rule evaluations" },
  { value: "did_not_match", label: "Did not match" },
  { value: "missing_data", label: "Missing data" },
];

export function formatUnmatchedVmRuleEvaluationSummary(
  evaluation: VmRuleEvaluationSummary | undefined,
): string {
  if (!evaluation) {
    return "View rule evaluation";
  }
  const parts: string[] = [];
  if (
    evaluation.unmatchedRuleCount !== undefined &&
    evaluation.unmatchedRuleCount > 0
  ) {
    parts.push(`${evaluation.unmatchedRuleCount} did not match`);
  }
  if (
    evaluation.missingDataRuleCount !== undefined &&
    evaluation.missingDataRuleCount > 0
  ) {
    parts.push(`${evaluation.missingDataRuleCount} missing data`);
  }
  if (
    evaluation.skippedRuleCount !== undefined &&
    evaluation.skippedRuleCount > 0
  ) {
    parts.push(`${evaluation.skippedRuleCount} skipped`);
  }
  return parts.length > 0 ? parts.join(" · ") : "View rule evaluation";
}

export function getRuleEvidenceConditionResultLabel(
  result: RuleEvidenceConditionResult,
): string {
  switch (result) {
    case "matched":
      return "Matched";
    case "did_not_match":
      return "Did not match";
    case "data_unavailable":
      return "Data unavailable";
    case "not_evaluated":
      return "Not evaluated";
    default:
      return result;
  }
}

export function formatRuleEvidenceCollectedValue(
  collectedValue: VmRuleEvidenceCondition["collectedValue"],
  conditionResult: RuleEvidenceConditionResult,
): string {
  if (Object.keys(collectedValue).length === 0) {
    return conditionResult === "data_unavailable" ? "Not collected" : "—";
  }
  const preferred =
    collectedValue.value ??
    collectedValue.display ??
    collectedValue.text ??
    collectedValue.stringValue ??
    collectedValue.string_value;
  if (
    preferred !== undefined &&
    preferred !== null &&
    String(preferred) !== ""
  ) {
    return String(preferred);
  }
  const entries = Object.entries(collectedValue);
  if (entries.length === 1) {
    const [, only] = entries[0];
    if (only !== undefined && only !== null) {
      return String(only);
    }
  }
  return conditionResult === "data_unavailable" ? "Not collected" : "—";
}

/** Rule-level explanation shown above condition evidence in detection details. */
export function formatVmRuleEvidenceResultSummary(
  rule: VmRuleEvidenceRule,
): string | null {
  if (rule.result === "data_unavailable") {
    return "Required condition data was unavailable, so this rule could not be evaluated conclusively.";
  }
  if (rule.result === "skipped") {
    return "This rule was skipped during detection.";
  }

  const matched = rule.matchedConditions;
  const total = rule.totalConditions ?? rule.conditions?.length ?? undefined;
  const min = rule.minMatched;

  if (
    rule.result === "did_not_match" &&
    matched !== undefined &&
    total !== undefined &&
    min !== undefined
  ) {
    return `${matched} of ${total} conditions matched. At least ${min} matches are required.`;
  }

  if (
    rule.result === "matched" &&
    matched !== undefined &&
    total !== undefined
  ) {
    return `${matched} of ${total} conditions matched.`;
  }

  return null;
}

export function formatVmRuleEvidenceConditionsMatched(
  rule: VmRuleEvidenceRule,
): string {
  if (
    rule.matchedConditions !== undefined &&
    rule.totalConditions !== undefined
  ) {
    return `${rule.matchedConditions} of ${rule.totalConditions}`;
  }
  return "—";
}

export function getRuleEvidenceResultLabelColor(
  result: RuleEvidenceResult,
): "green" | "orange" | "grey" {
  switch (result) {
    case "matched":
      return "green";
    case "did_not_match":
      return "orange";
    default:
      return "grey";
  }
}

export function getRuleEvidenceConditionResultLabelColor(
  result: RuleEvidenceConditionResult,
): "green" | "orange" | "grey" {
  switch (result) {
    case "matched":
      return "green";
    case "did_not_match":
      return "orange";
    default:
      return "grey";
  }
}

export function getVmRuleEvidenceRuleKindLabel(
  kind: VmRuleEvidenceRule["kind"],
): string {
  return kind === "custom" ? "Custom" : "Built-in";
}

export function unmatchedVmMatchesEvaluationFilter(
  evaluation: VmRuleEvaluationSummary | undefined,
  filter: UnmatchedListEvaluationFilter,
): boolean {
  if (filter === "all") {
    return true;
  }
  if (!evaluation) {
    return false;
  }
  if (filter === "did_not_match") {
    return (evaluation.unmatchedRuleCount ?? 0) > 0;
  }
  return (evaluation.missingDataRuleCount ?? 0) > 0;
}
