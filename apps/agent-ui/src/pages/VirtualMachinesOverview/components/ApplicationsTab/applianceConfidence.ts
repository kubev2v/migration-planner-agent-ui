import type { ApplianceRuleMaxConfidence } from "./applianceRulesApi";

/** API confidence level: 1 low, 2 medium, 3 high. */
export function confidenceLevelToPercent(level: number): number {
  switch (level) {
    case 3:
      return 75;
    case 2:
      return 50;
    case 1:
      return 25;
    default:
      return 0;
  }
}

export function maxConfidenceToPercent(
  confidence: ApplianceRuleMaxConfidence,
): number {
  switch (confidence) {
    case "high":
      return 75;
    case "medium":
      return 50;
    default:
      return 25;
  }
}

export function percentToConfidenceLabel(percent: number): string {
  if (percent >= 75) {
    return "High";
  }
  if (percent >= 50) {
    return "Medium";
  }
  if (percent >= 25) {
    return "Low";
  }
  return "—";
}
