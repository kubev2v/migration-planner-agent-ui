import type { AgentApiClient } from "../../../../api/agentApi";
import { getAgentApiBasePath } from "../../../../api/agentApiConfig";
import { maxConfidenceToPercent } from "./applianceConfidence";
import type { ApplianceRuleOsvVerdict } from "./applianceRulesApi";

export type ApplianceMigrationReadiness =
  | "not_supported"
  | "preparation_needed"
  | "supported"
  | "unknown";

export interface ApplianceMatchingRule {
  ruleId: string;
  name: string;
}

export interface ApplianceVmGroup {
  id: string;
  name: string;
}

export interface ApplianceVm {
  id: string;
  name: string;
  /** Detection confidence for this VM (percent), when provided by the API. */
  confidence?: number;
  /** Count of enabled rules that matched this VM, when provided by the API. */
  matchedRuleCount?: number;
  matchingRules?: ApplianceMatchingRule[];
  labels?: string[];
  groups?: ApplianceVmGroup[];
}

export interface ApplianceOverview {
  ruleId?: string;
  name: string;
  vendor: string;
  version: string;
  category?: string;
  migrationReadiness?: ApplianceMigrationReadiness;
  confidence: number;
  vmCount: number;
  vms: ApplianceVm[];
}

export interface UndetectedVm {
  id: string;
  name: string;
}

export interface ApplianceUnmatchedVmsResult {
  unmatchedVmCount: number;
  unmatchedVms: UndetectedVm[];
}

const APPLIANCE_FETCH_PAGE_SIZE = 100;
const UNMATCHED_RULE_EXPRESSION = "matchingRuleCount = 0";

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function parseConfidencePercent(value: unknown): number {
  if (value === "high") {
    return maxConfidenceToPercent("high");
  }
  if (value === "medium") {
    return maxConfidenceToPercent("medium");
  }
  if (value === "low") {
    return maxConfidenceToPercent("low");
  }
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0 && numeric <= 3) {
    switch (numeric) {
      case 3:
        return maxConfidenceToPercent("high");
      case 2:
        return maxConfidenceToPercent("medium");
      case 1:
        return maxConfidenceToPercent("low");
      default:
        return 0;
    }
  }
  if (Number.isFinite(numeric) && numeric > 3) {
    return numeric;
  }
  return 0;
}

function parseMigrationReadiness(
  value: unknown,
): ApplianceMigrationReadiness | undefined {
  if (
    value === "not_supported" ||
    value === "preparation_needed" ||
    value === "supported" ||
    value === "unknown"
  ) {
    return value;
  }
  return undefined;
}

function mapMatchingRuleFromApi(raw: unknown): ApplianceMatchingRule | null {
  const record = asRecord(raw);
  const ruleId = record.ruleId ?? record.rule_id;
  const name = record.name;
  if (ruleId === undefined || name === undefined) {
    return null;
  }
  return { ruleId: String(ruleId), name: String(name) };
}

function mapVmGroupFromApi(raw: unknown): ApplianceVmGroup | null {
  const record = asRecord(raw);
  if (record.id === undefined || record.name === undefined) {
    return null;
  }
  return { id: String(record.id), name: String(record.name) };
}

function mapApplianceVmFromApi(raw: unknown): ApplianceVm {
  const record = asRecord(raw);
  const matchingRulesRaw = record.matchingRules ?? record.matching_rules;
  const matchingRules = Array.isArray(matchingRulesRaw)
    ? matchingRulesRaw
        .map(mapMatchingRuleFromApi)
        .filter((rule): rule is ApplianceMatchingRule => rule !== null)
    : [];
  const computed = Number(
    record.computedConfidence ?? record.computed_confidence,
  );
  const matchedRules = Number(
    record.matchedRuleCount ??
      record.matched_rule_count ??
      record.matchingRules ??
      record.matching_rules,
  );
  const labelsRaw = record.labels;
  const labels = Array.isArray(labelsRaw)
    ? labelsRaw.map((label) => String(label))
    : undefined;
  const groupsRaw = record.groups;
  const groups = Array.isArray(groupsRaw)
    ? groupsRaw
        .map(mapVmGroupFromApi)
        .filter((group): group is ApplianceVmGroup => group !== null)
    : undefined;

  const confidenceFromApi = parseConfidencePercent(record.confidence);
  const legacyComputed =
    Number.isFinite(computed) && computed > 0
      ? parseConfidencePercent(computed)
      : undefined;

  return {
    id: String(record.id ?? ""),
    name: String(record.name ?? ""),
    confidence: confidenceFromApi > 0 ? confidenceFromApi : legacyComputed,
    matchedRuleCount:
      matchingRules.length > 0
        ? matchingRules.length
        : Number.isFinite(matchedRules) && matchedRules >= 0
          ? matchedRules
          : undefined,
    matchingRules: matchingRules.length > 0 ? matchingRules : undefined,
    labels,
    groups,
  };
}

function mapApplianceEvidenceFromApi(raw: unknown): ApplianceOverview {
  const record = asRecord(raw);
  const vmsRaw = record.vms;
  const vms = Array.isArray(vmsRaw) ? vmsRaw.map(mapApplianceVmFromApi) : [];
  const ruleConfidence = parseConfidencePercent(
    record.ruleConfidence ?? record.confidence,
  );
  const legacyConfidence = Number(record.confidence);
  const confidencePercent =
    ruleConfidence > 0
      ? ruleConfidence
      : Number.isFinite(legacyConfidence) && legacyConfidence > 3
        ? legacyConfidence
        : ruleConfidence;

  const ruleIdRaw = record.ruleId ?? record.rule_id;
  const categoryRaw = record.category;

  return {
    ruleId: ruleIdRaw !== undefined ? String(ruleIdRaw) : undefined,
    name: String(record.name ?? ""),
    vendor: String(record.vendor ?? "Unknown"),
    version: String(record.version ?? ""),
    category: categoryRaw !== undefined ? String(categoryRaw) : undefined,
    migrationReadiness: parseMigrationReadiness(
      record.migrationReadiness ?? record.migration_readiness,
    ),
    confidence: confidencePercent,
    vmCount: Number(record.vmCount ?? record.vm_count ?? vms.length),
    vms,
  };
}

interface ApplianceListPage {
  appliances: ApplianceOverview[];
  pageCount: number;
}

function parseApplianceListPagePayload(data: unknown): ApplianceListPage {
  if (Array.isArray(data)) {
    return {
      appliances: data.map(mapApplianceEvidenceFromApi),
      pageCount: 1,
    };
  }
  const record = asRecord(data);
  const appliancesRaw = record.appliances ?? record.detected;
  const appliances = Array.isArray(appliancesRaw)
    ? appliancesRaw.map(mapApplianceEvidenceFromApi)
    : [];
  const pageCount = Number(record.pageCount ?? record.page_count ?? 1);
  return {
    appliances,
    pageCount: Number.isFinite(pageCount) && pageCount > 0 ? pageCount : 1,
  };
}

async function fetchAppliancePages(
  buildUrl: (page: number) => string,
): Promise<ApplianceOverview[]> {
  const all: ApplianceOverview[] = [];
  let page = 1;
  let pageCount = 1;

  while (page <= pageCount) {
    const response = await fetch(buildUrl(page), { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    const data: unknown = await response.json();
    const parsed = parseApplianceListPagePayload(data);
    all.push(...parsed.appliances);
    pageCount = parsed.pageCount;
    page += 1;
  }

  return all;
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `HTTP ${response.status}: ${response.statusText}`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        message = body.error;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

interface RuleEvidenceListPage {
  virtualMachines: UndetectedVm[];
  pageCount: number;
}

function parseRuleEvidenceListPage(data: unknown): RuleEvidenceListPage {
  const record = asRecord(data);
  const vmsRaw = record.virtualMachines ?? record.virtual_machines;
  const virtualMachines = Array.isArray(vmsRaw)
    ? vmsRaw.map((vm) => {
        const r = asRecord(vm);
        return { id: String(r.id ?? ""), name: String(r.name ?? "") };
      })
    : [];
  const pageCount = Number(record.pageCount ?? record.page_count ?? 1);
  return {
    virtualMachines,
    pageCount: Number.isFinite(pageCount) && pageCount > 0 ? pageCount : 1,
  };
}

async function fetchUnmatchedVmPages(
  buildUrl: (page: number) => string,
): Promise<UndetectedVm[]> {
  const all: UndetectedVm[] = [];
  let page = 1;
  let pageCount = 1;

  while (page <= pageCount) {
    const response = await fetch(buildUrl(page), { cache: "no-store" });
    const data = await parseJsonResponse<unknown>(response);
    const parsed = parseRuleEvidenceListPage(data);
    all.push(...parsed.virtualMachines);
    pageCount = parsed.pageCount;
    page += 1;
  }

  return all;
}

export function getApplianceRowKey(appliance: ApplianceOverview): string {
  return appliance.ruleId ?? appliance.name;
}

export function migrationReadinessToOsvVerdict(
  readiness: ApplianceMigrationReadiness | undefined,
): ApplianceRuleOsvVerdict {
  switch (readiness) {
    case "not_supported":
      return "blocked";
    case "preparation_needed":
      return "conditional";
    case "supported":
      return "supported";
    default:
      return "unknown";
  }
}

export function filterAppliancesByVmIds(
  appliances: ApplianceOverview[],
  vmIds: Set<string>,
): ApplianceOverview[] {
  if (vmIds.size === 0) {
    return [];
  }
  return appliances
    .map((appliance) => {
      const vms = appliance.vms.filter((vm) => vmIds.has(vm.id));
      if (vms.length === 0) {
        return null;
      }
      return {
        ...appliance,
        vms,
        vmCount: vms.length,
      };
    })
    .filter((appliance): appliance is ApplianceOverview => appliance !== null);
}

export function filterUnmatchedVmsByIds(
  vms: UndetectedVm[],
  vmIds: Set<string>,
): UndetectedVm[] {
  if (vmIds.size === 0) {
    return [];
  }
  return vms.filter((vm) => vmIds.has(vm.id));
}

/** List all appliances detected in a collection (`GET /collections/{id}/appliances`). */
export async function listAllCollectionAppliances(
  agentApi: AgentApiClient,
  collectionId: string,
): Promise<ApplianceOverview[]> {
  const basePath = getAgentApiBasePath(agentApi);
  return fetchAppliancePages((page) => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(APPLIANCE_FETCH_PAGE_SIZE),
    });
    return `${basePath}/collections/${encodeURIComponent(collectionId)}/appliances?${params}`;
  });
}

/** List all appliances on a group's VMs (`GET /groups/{groupId}/appliances`). */
export async function listAllGroupAppliances(
  agentApi: AgentApiClient,
  groupId: string,
): Promise<ApplianceOverview[]> {
  const basePath = getAgentApiBasePath(agentApi);
  return fetchAppliancePages((page) => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(APPLIANCE_FETCH_PAGE_SIZE),
    });
    return `${basePath}/groups/${encodeURIComponent(groupId)}/appliances?${params}`;
  });
}

/** @deprecated Use {@link listAllCollectionAppliances} */
export async function listCollectionAppliances(
  agentApi: AgentApiClient,
  collectionId: string,
): Promise<ApplianceOverview[]> {
  return listAllCollectionAppliances(agentApi, collectionId);
}

/** @deprecated Use {@link listAllGroupAppliances} */
export async function listGroupAppliances(
  agentApi: AgentApiClient,
  groupId: string,
): Promise<ApplianceOverview[]> {
  return listAllGroupAppliances(agentApi, groupId);
}

export async function listCollectionUnmatchedVms(
  agentApi: AgentApiClient,
  collectionId: string,
): Promise<ApplianceUnmatchedVmsResult> {
  const basePath = getAgentApiBasePath(agentApi);
  const unmatchedVms = await fetchUnmatchedVmPages((page) => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(APPLIANCE_FETCH_PAGE_SIZE),
      byExpression: UNMATCHED_RULE_EXPRESSION,
    });
    return `${basePath}/collections/${encodeURIComponent(collectionId)}/rule-evidences?${params}`;
  });
  return {
    unmatchedVmCount: unmatchedVms.length,
    unmatchedVms,
  };
}

export async function listGroupUnmatchedVms(
  agentApi: AgentApiClient,
  groupId: string,
): Promise<ApplianceUnmatchedVmsResult> {
  const basePath = getAgentApiBasePath(agentApi);
  const unmatchedVms = await fetchUnmatchedVmPages((page) => {
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(APPLIANCE_FETCH_PAGE_SIZE),
      byExpression: UNMATCHED_RULE_EXPRESSION,
    });
    return `${basePath}/groups/${encodeURIComponent(groupId)}/rule-evidences?${params}`;
  });
  return {
    unmatchedVmCount: unmatchedVms.length,
    unmatchedVms,
  };
}

/** Per-rule VM counts from stored detection results, keyed by rule id and rule name. */
export function buildRuleMatchingVmCounts(
  appliances: ApplianceOverview[] | undefined,
): Map<string, number> {
  const map = new Map<string, number>();
  if (!appliances) {
    return map;
  }
  for (const entry of appliances) {
    if (entry.ruleId) {
      map.set(entry.ruleId, entry.vmCount);
    }
    map.set(entry.name, entry.vmCount);
  }
  return map;
}
