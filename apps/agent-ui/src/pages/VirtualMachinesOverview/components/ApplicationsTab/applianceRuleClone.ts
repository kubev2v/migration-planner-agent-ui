import type { ApplianceRule, ApplianceRuleRequest } from "./applianceRulesApi";

export function buildClonedRuleName(
  sourceName: string,
  existingNames: Set<string>,
): string {
  const base = `Copy of ${sourceName}`;
  if (!existingNames.has(base)) {
    return base;
  }
  let suffix = 2;
  while (existingNames.has(`${base} (${suffix})`)) {
    suffix += 1;
  }
  return `${base} (${suffix})`;
}

export function cloneRuleRequest(
  rule: ApplianceRule,
  existingRuleNames: Iterable<string>,
): ApplianceRuleRequest {
  const names = new Set(existingRuleNames);
  return {
    name: buildClonedRuleName(rule.name, names),
    vendor: rule.vendor,
    category: rule.category,
    osv_verdict: rule.osv_verdict,
    max_confidence: rule.max_confidence,
    min_matched: rule.min_matched,
    conditions: rule.conditions.map((c) => ({
      name: c.name,
      expression: c.expression,
      function: c.function,
    })),
  };
}
