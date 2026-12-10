import type { AgentApiClient } from "../../../../api/agentApi";
import { getAgentApiBasePath } from "../../../../api/agentApiConfig";
import { confidenceLevelToPercent } from "./applianceConfidence";

export interface ApplianceVm {
  id: string;
  name: string;
  /** Detection confidence for this VM (percent), when provided by the API. */
  confidence?: number;
  /** Count of enabled rules that matched this VM, when provided by the API. */
  matchedRuleCount?: number;
}

export interface ApplianceOverview {
  name: string;
  vendor: string;
  version: string;
  confidence: number;
  vmCount: number;
  vms: ApplianceVm[];
}

export interface UndetectedVm {
  id: string;
  name: string;
}

export interface ApplianceDetectionResult {
  appliances: ApplianceOverview[];
  undetectedVmCount: number;
  undetectedVms: UndetectedVm[];
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function mapApplianceVmFromApi(raw: unknown): ApplianceVm {
  const record = asRecord(raw);
  const computed = Number(
    record.computedConfidence ?? record.computed_confidence,
  );
  const matchedRules = Number(
    record.matchedRuleCount ??
      record.matched_rule_count ??
      record.matchingRules ??
      record.matching_rules,
  );
  return {
    id: String(record.id ?? ""),
    name: String(record.name ?? ""),
    confidence:
      Number.isFinite(computed) && computed > 0
        ? confidenceLevelToPercent(computed)
        : undefined,
    matchedRuleCount:
      Number.isFinite(matchedRules) && matchedRules >= 0
        ? matchedRules
        : undefined,
  };
}

function mapApplianceEvidenceFromApi(raw: unknown): ApplianceOverview {
  const record = asRecord(raw);
  const vmsRaw = record.vms;
  const vms = Array.isArray(vmsRaw) ? vmsRaw.map(mapApplianceVmFromApi) : [];
  const ruleConfidence = Number(
    record.ruleConfidence ?? record.confidence ?? 0,
  );
  const legacyConfidence = Number(record.confidence);
  const confidencePercent = Number.isFinite(ruleConfidence)
    ? confidenceLevelToPercent(ruleConfidence)
    : legacyConfidence;

  return {
    name: String(record.name ?? ""),
    vendor: String(record.vendor ?? "Unknown"),
    version: String(record.version ?? ""),
    confidence: confidencePercent,
    vmCount: Number(record.vmCount ?? record.vm_count ?? vms.length),
    vms,
  };
}

function parseApplianceListPayload(data: unknown): ApplianceOverview[] {
  if (Array.isArray(data)) {
    return data.map(mapApplianceEvidenceFromApi);
  }
  const record = asRecord(data);
  const appliances = record.appliances ?? record.detected;
  if (Array.isArray(appliances)) {
    return appliances.map(mapApplianceEvidenceFromApi);
  }
  return [];
}

async function parseApplianceListResponse(
  response: Response,
): Promise<ApplianceOverview[]> {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }
  const data: unknown = await response.json();
  return parseApplianceListPayload(data);
}

function mapDetectionResponse(data: unknown): ApplianceDetectionResult {
  const record = asRecord(data);
  const undetectedRaw = record.undetectedVms ?? record.undetected_vms;
  const undetectedVms = Array.isArray(undetectedRaw)
    ? undetectedRaw.map((vm) => {
        const r = asRecord(vm);
        return { id: String(r.id ?? ""), name: String(r.name ?? "") };
      })
    : [];
  const appliances = parseApplianceListPayload(record.detected ?? record);

  return {
    appliances,
    undetectedVmCount: Number(
      record.undetectedVmCount ??
        record.undetected_vm_count ??
        undetectedVms.length,
    ),
    undetectedVms,
  };
}

/** List appliances detected in a collection (`GET /collections/{id}/appliances`). */
export async function listCollectionAppliances(
  agentApi: AgentApiClient,
  collectionId: string,
): Promise<ApplianceOverview[]> {
  const basePath = getAgentApiBasePath(agentApi);
  const url = `${basePath}/collections/${encodeURIComponent(collectionId)}/appliances`;
  const response = await fetch(url, { cache: "no-store" });
  return parseApplianceListResponse(response);
}

/** List appliances on a group's VMs (`GET /groups/{groupId}/appliances`). */
export async function listGroupAppliances(
  agentApi: AgentApiClient,
  groupId: string,
): Promise<ApplianceOverview[]> {
  const basePath = getAgentApiBasePath(agentApi);
  const url = `${basePath}/groups/${encodeURIComponent(groupId)}/appliances`;
  const response = await fetch(url, { cache: "no-store" });
  return parseApplianceListResponse(response);
}

async function listFallbackDetectionResult(
  agentApi: AgentApiClient,
  collectionId: string,
): Promise<ApplianceDetectionResult> {
  const appliances = await listCollectionAppliances(agentApi, collectionId);
  return {
    appliances,
    undetectedVmCount: 0,
    undetectedVms: [],
  };
}

/**
 * Run appliance detection for a collection (`POST /collections/{id}/appliances`).
 * Returns grouped detections and VMs with no enabled-rule match.
 */
export async function detectCollectionAppliances(
  agentApi: AgentApiClient,
  collectionId: string,
  filterExpression?: string,
): Promise<ApplianceDetectionResult> {
  const basePath = getAgentApiBasePath(agentApi);
  const url = `${basePath}/collections/${encodeURIComponent(collectionId)}/appliances`;
  const trimmedFilter = filterExpression?.trim();
  const requestInit: RequestInit = {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
  };
  if (trimmedFilter) {
    requestInit.body = JSON.stringify({ filterExpression: trimmedFilter });
  }
  const response = await fetch(url, requestInit);
  if (!response.ok) {
    if (response.status === 404) {
      return listFallbackDetectionResult(agentApi, collectionId);
    }
    let message = `HTTP ${response.status}: ${response.statusText}`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        message = body.error;
      }
    } catch {
      // keep default
    }
    throw new Error(message);
  }
  const data: unknown = await response.json();
  return mapDetectionResponse(data);
}

/** Per-rule VM counts from rule-based detection (`POST .../appliances`), keyed by rule name. */
export function buildRuleMatchingVmCounts(
  detection: ApplianceDetectionResult | undefined,
): Map<string, number> {
  const map = new Map<string, number>();
  if (!detection) {
    return map;
  }
  for (const entry of detection.appliances) {
    map.set(entry.name, entry.vmCount);
  }
  return map;
}
