import type { AgentApiClient } from "../../../../api/agentApi";
import { getAgentApiBasePath } from "../../../../api/agentApiConfig";

export type ApplianceRuleKind = "default" | "custom";
export type ApplianceRuleOsvVerdict =
  | "blocked"
  | "conditional"
  | "supported"
  | "unknown";

/** Allowed values for rule `osv_verdict` (form + JSON). */
export const APPLIANCE_RULE_OSV_VERDICTS: ApplianceRuleOsvVerdict[] = [
  "blocked",
  "conditional",
  "supported",
  "unknown",
];

export type ApplianceRuleMaxConfidence = "high" | "medium" | "low";

export interface ApplianceRuleCondition {
  name: string;
  expression?: string;
  function?: {
    name: string;
    disk_geometry?: {
      disks: number[];
      mode: "exact" | "superset";
      tolerance_mib: number;
    };
  };
}

export interface ApplianceRule {
  id?: string;
  name: string;
  vendor: string;
  category: string;
  osv_verdict: ApplianceRuleOsvVerdict;
  max_confidence: ApplianceRuleMaxConfidence;
  kind: ApplianceRuleKind;
  active: boolean;
  min_matched: number;
  conditions: ApplianceRuleCondition[];
}

export type ApplianceRuleRequest = Omit<
  ApplianceRule,
  "id" | "kind" | "active"
>;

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

function rulesBaseUrl(agentApi: AgentApiClient): string {
  return `${getAgentApiBasePath(agentApi)}/appliances/rules`;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function parseConfidence(
  value: unknown,
): ApplianceRuleMaxConfidence | undefined {
  if (value === "high" || value === "medium" || value === "low") {
    return value;
  }
  return undefined;
}

function parseOsvVerdict(value: unknown): ApplianceRuleOsvVerdict | undefined {
  if (
    value === "blocked" ||
    value === "conditional" ||
    value === "supported" ||
    value === "unknown"
  ) {
    return value;
  }
  return undefined;
}

function parseDiskGeometry(
  raw: Record<string, unknown>,
): NonNullable<ApplianceRuleCondition["function"]>["disk_geometry"] {
  const disksRaw = raw.disks ?? [];
  const disks = Array.isArray(disksRaw)
    ? disksRaw.map((d) => Number(d)).filter((d) => !Number.isNaN(d))
    : [];
  const mode = raw.mode === "superset" ? "superset" : "exact";
  const tolerance = Number(raw.toleranceMib ?? raw.tolerance_mib ?? 0);
  return {
    disks,
    mode,
    tolerance_mib: tolerance,
  };
}

function mapConditionFromApi(raw: unknown): ApplianceRuleCondition {
  const record = asRecord(raw);
  const fnRecord = asRecord(record.function);
  const diskGeometryRaw =
    fnRecord.diskGeometry ?? fnRecord.disk_geometry ?? null;

  if (diskGeometryRaw) {
    return {
      name: String(record.name ?? ""),
      function: {
        name: String(fnRecord.name ?? "disk_geometry"),
        disk_geometry: parseDiskGeometry(asRecord(diskGeometryRaw)),
      },
    };
  }

  return {
    name: String(record.name ?? ""),
    expression:
      record.expression !== undefined ? String(record.expression) : undefined,
  };
}

export function mapApplianceRuleFromApi(raw: unknown): ApplianceRule {
  const record = asRecord(raw);
  const osv =
    parseOsvVerdict(record.osvVerdict) ??
    parseOsvVerdict(record.osv_verdict) ??
    "unknown";
  const confidence =
    parseConfidence(record.confidence) ??
    parseConfidence(record.max_confidence) ??
    "low";
  const minMatched = Number(record.minMatched ?? record.min_matched ?? 1);
  const conditionsRaw = record.conditions;
  const conditions = Array.isArray(conditionsRaw)
    ? conditionsRaw.map(mapConditionFromApi)
    : [];

  return {
    id: record.id !== undefined ? String(record.id) : undefined,
    name: String(record.name ?? ""),
    vendor: String(record.vendor ?? ""),
    category: String(record.category ?? ""),
    osv_verdict: osv,
    max_confidence: confidence,
    kind: record.kind === "custom" ? "custom" : "default",
    active: record.active !== false,
    min_matched: Number.isFinite(minMatched) && minMatched > 0 ? minMatched : 1,
    conditions,
  };
}

function mapConditionToApi(
  condition: ApplianceRuleCondition,
): Record<string, unknown> {
  const geometry = condition.function?.disk_geometry;
  if (geometry) {
    return {
      name: condition.name,
      function: {
        name: condition.function?.name ?? "disk_geometry",
        diskGeometry: {
          disks: geometry.disks,
          mode: geometry.mode,
          toleranceMib: geometry.tolerance_mib,
        },
      },
    };
  }
  return {
    name: condition.name,
    expression: condition.expression,
  };
}

export function mapApplianceRuleRequestToApi(
  request: ApplianceRuleRequest,
): Record<string, unknown> {
  return {
    name: request.name,
    vendor: request.vendor,
    category: request.category,
    osvVerdict: request.osv_verdict,
    confidence: request.max_confidence,
    minMatched: request.min_matched,
    conditions: request.conditions.map(mapConditionToApi),
  };
}

export async function listApplianceRules(
  agentApi: AgentApiClient,
): Promise<ApplianceRule[]> {
  const response = await fetch(rulesBaseUrl(agentApi), { cache: "no-store" });
  const data = await parseJsonResponse<{ rules?: unknown[] }>(response);
  return (data.rules ?? []).map(mapApplianceRuleFromApi);
}

export async function createApplianceRule(
  agentApi: AgentApiClient,
  request: ApplianceRuleRequest,
): Promise<ApplianceRule> {
  const response = await fetch(rulesBaseUrl(agentApi), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mapApplianceRuleRequestToApi(request)),
  });
  const created = await parseJsonResponse<unknown>(response);
  return mapApplianceRuleFromApi(created);
}

export async function updateApplianceRule(
  agentApi: AgentApiClient,
  ruleId: string,
  request: ApplianceRuleRequest,
): Promise<ApplianceRule> {
  const response = await fetch(
    `${rulesBaseUrl(agentApi)}/${encodeURIComponent(ruleId)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mapApplianceRuleRequestToApi(request)),
    },
  );
  const updated = await parseJsonResponse<unknown>(response);
  return mapApplianceRuleFromApi(updated);
}

export async function patchApplianceRuleActive(
  agentApi: AgentApiClient,
  ruleId: string,
  active: boolean,
): Promise<ApplianceRule> {
  const response = await fetch(
    `${rulesBaseUrl(agentApi)}/${encodeURIComponent(ruleId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active }),
    },
  );
  const patched = await parseJsonResponse<unknown>(response);
  return mapApplianceRuleFromApi(patched);
}

export async function deleteApplianceRule(
  agentApi: AgentApiClient,
  ruleId: string,
): Promise<void> {
  const response = await fetch(
    `${rulesBaseUrl(agentApi)}/${encodeURIComponent(ruleId)}`,
    { method: "DELETE" },
  );
  if (!response.ok && response.status !== 204) {
    await parseJsonResponse(response);
  }
}
