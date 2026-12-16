import type { ApplianceRuleMaxConfidence } from "./applianceRulesApi";

export const CONFIDENCE_HELP_TOOLTIP =
  "Confidence estimates how closely a virtual machine's identity signals match known appliance patterns. Stronger, more specific matches increase confidence; incomplete or ambiguous signals reduce confidence.";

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
