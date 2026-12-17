import { parseExpressionToConditionForm } from "./applianceRuleRequestBuilder";
import {
  APPLIANCE_RULE_OSV_VERDICTS,
  type ApplianceRule,
  type ApplianceRuleCondition,
  type ApplianceRuleMaxConfidence,
  type ApplianceRuleOsvVerdict,
} from "./applianceRulesApi";

const CONDITION_DISPLAY: Record<string, string> = {
  vapp_product: "Product name",
  annotation: "Annotation",
  guest_id: "Guest ID",
  mount_preffix: "Mount prefix",
  nic_count: "NIC count",
  disk_geometry: "Disk geometry",
  nested_hv: "Nested HV",
  name: "VM name",
};

export function getRuleConditionDisplayName(conditionName: string): string {
  return CONDITION_DISPLAY[conditionName] ?? conditionName;
}

const SIGNATURE_CONDITION_TYPE: Record<string, string> = {
  vapp_product: "product",
  annotation: "annotation",
  guest_id: "guest id",
  name: "name",
  mount_preffix: "mount prefix",
  nic_count: "NIC count",
  disk_geometry: "disk geometry",
  nested_hv: "nested HV",
};

function abbreviateApplianceFamilyName(familyName: string): string {
  const parenMatch = /^(.+?)\s*\(([^)]+)\)\s*$/.exec(familyName);
  if (parenMatch) {
    const firstWord = parenMatch[1].trim().split(/\s+/)[0] ?? "";
    const shortCode = parenMatch[2].trim();
    return `${firstWord} ${shortCode}`;
  }
  if (familyName.includes("BIG-IP")) {
    return "BIG-IP";
  }
  if (familyName.includes("PowerProtect")) {
    return "PowerProtect";
  }
  return familyName.split(/\s+/)[0] ?? familyName;
}

export function getRuleDisplayName(rule: ApplianceRule): string {
  if (rule.kind === "custom") {
    return rule.name;
  }
  if (rule.conditions.length === 1) {
    const condition = rule.conditions[0];
    const type =
      SIGNATURE_CONDITION_TYPE[condition.name] ??
      getRuleConditionDisplayName(condition.name).toLowerCase();
    return `${abbreviateApplianceFamilyName(rule.name)} ${type} signature`;
  }
  return rule.name;
}

export function getRuleKindLabel(kind: ApplianceRule["kind"]): string {
  return kind === "custom" ? "Custom" : "Built-in";
}

export function getOsvVerdictLabel(verdict: ApplianceRuleOsvVerdict): string {
  switch (verdict) {
    case "supported":
      return "Ready to migrate";
    case "conditional":
      return "Review required";
    case "blocked":
      return "Migration blocked";
    default:
      return "Preparation needed";
  }
}

export const APPLIANCE_RULE_OSV_VERDICT_OPTIONS: {
  value: ApplianceRuleOsvVerdict;
  label: string;
}[] = APPLIANCE_RULE_OSV_VERDICTS.map((value) => ({
  value,
  label: getOsvVerdictLabel(value),
}));

export function getOsvVerdictLabelColor(
  verdict: ApplianceRuleOsvVerdict,
): "green" | "orange" | "red" | "blue" {
  switch (verdict) {
    case "supported":
      return "green";
    case "conditional":
      return "orange";
    case "blocked":
      return "red";
    default:
      return "blue";
  }
}

export function getMaxConfidenceLabel(
  confidence: ApplianceRuleMaxConfidence,
): string {
  switch (confidence) {
    case "high":
      return "High";
    case "medium":
      return "Medium";
    default:
      return "Low";
  }
}

export function getMaxConfidencePercent(
  confidence: ApplianceRuleMaxConfidence,
): string {
  switch (confidence) {
    case "high":
      return "75%";
    case "medium":
      return "50%";
    default:
      return "25%";
  }
}

export function getRuleStatusLabel(rule: ApplianceRule): string {
  return rule.active ? "Enabled" : "Disabled";
}

export function getRuleStatusTooltip(rule: ApplianceRule): string {
  if (rule.active) {
    return "Rule is enabled and participates in appliance detection.";
  }
  return "Rule is disabled and is not used for detection. Enable it to include it in the next detection run.";
}

export function getRuleRowKey(rule: ApplianceRule): string {
  return rule.id ?? rule.name;
}

export function formatRuleConditionDetail(
  condition: ApplianceRuleCondition,
): string {
  const geometry = condition.function?.disk_geometry;
  if (geometry) {
    const disks = geometry.disks.join(", ");
    return `Disk geometry (${geometry.mode}): ${disks} MiB, tolerance ${geometry.tolerance_mib} MiB`;
  }
  if (condition.expression) {
    return condition.expression;
  }
  return "—";
}

/** User-facing condition summary for expanded rule rows (matches design copy). */
export function formatConditionHumanSummary(
  condition: ApplianceRuleCondition,
): string {
  const geometry = condition.function?.disk_geometry;
  if (geometry) {
    const disks = geometry.disks.join(", ");
    return `Disk geometry (${geometry.mode}) matches sizes ${disks} MiB within ${geometry.tolerance_mib} MiB tolerance`;
  }

  const parsed = parseExpressionToConditionForm(condition);
  const label = getRuleConditionDisplayName(condition.name);
  const trimmed = parsed.value.trim();

  if (!trimmed) {
    return formatRuleConditionDetail(condition);
  }

  const displayValue = trimmed.replace(/\*+$/, "");

  if (parsed.operator === "equals") {
    return `${label} equals "${displayValue}"`;
  }

  if (parsed.operator === "regex") {
    return `${label} matches /${trimmed}/`;
  }

  return `${label} contains "${displayValue}"`;
}

export function formatRuleMatchRequirement(rule: ApplianceRule): string {
  const total = rule.conditions.length;
  const min = rule.min_matched;
  if (total === 1) {
    return `At least ${min} of 1 condition must match.`;
  }
  return `At least ${min} of ${total} conditions must match.`;
}
