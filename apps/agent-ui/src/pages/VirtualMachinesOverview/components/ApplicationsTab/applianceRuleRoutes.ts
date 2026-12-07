export const APPLIANCE_RULE_PATHS = {
  create: "/report/appliance-rules/create",
  createJson: "/report/appliance-rules/create/json",
} as const;

import { APPLIANCES_SUBTAB_PARAM } from "../../reportTabNavigation";

export function defaultApplianceRulesReturnTo(): string {
  return `/report/vms-overview?tab=appliances&${APPLIANCES_SUBTAB_PARAM}=rules`;
}

export function resolveReturnTo(searchParams: URLSearchParams): string {
  const returnTo = searchParams.get("returnTo");
  if (returnTo?.startsWith("/report/")) {
    return returnTo;
  }
  return defaultApplianceRulesReturnTo();
}

export function buildCreateRuleFormUrl(returnTo: string): string {
  return `${APPLIANCE_RULE_PATHS.create}?returnTo=${encodeURIComponent(returnTo)}`;
}

export function buildCreateRuleJsonUrl(returnTo: string): string {
  return `${APPLIANCE_RULE_PATHS.createJson}?returnTo=${encodeURIComponent(returnTo)}`;
}

export function buildCloneRuleFormUrl(
  returnTo: string,
  cloneRuleId: string,
): string {
  const params = new URLSearchParams({
    returnTo,
    cloneRuleId,
  });
  return `${APPLIANCE_RULE_PATHS.create}?${params.toString()}`;
}

export function buildCloneRuleJsonUrl(
  returnTo: string,
  cloneRuleId: string,
): string {
  const params = new URLSearchParams({
    returnTo,
    cloneRuleId,
  });
  return `${APPLIANCE_RULE_PATHS.createJson}?${params.toString()}`;
}
