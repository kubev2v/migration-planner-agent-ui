import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentApiClient } from "../../../../api/agentApi";
import {
  buildRuleMatchingVmCounts,
  listAllCollectionAppliances,
  listAllGroupAppliances,
  listCollectionUnmatchedVms,
  listVmsMatchingApplianceRule,
} from "./appliancesApi";

const agentApi = {
  configuration: { basePath: "http://localhost/agent/api/v2" },
} as AgentApiClient;

type FetchFn = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

function jsonResponse(data: unknown): Response {
  return {
    ok: true,
    json: async () => data,
  } as Response;
}

describe("appliancesApi", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads all collection appliance pages from GET /collections/{id}/appliances", async () => {
    const fetchMock = vi
      .fn<FetchFn>()
      .mockResolvedValueOnce(
        jsonResponse({
          appliances: [
            {
              ruleId: "1",
              name: "F5 BIG-IP",
              vendor: "F5",
              category: "load_balancer",
              migrationReadiness: "supported",
              confidence: "high",
              vmCount: 1,
              vms: [
                {
                  id: "vm-1",
                  name: "lb-01",
                  confidence: "high",
                  matchingRules: [{ ruleId: "1", name: "F5 BIG-IP" }],
                  labels: [],
                  groups: [],
                },
              ],
            },
          ],
          total: 2,
          page: 1,
          pageCount: 2,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          appliances: [
            {
              ruleId: "2",
              name: "Palo Alto",
              vendor: "Palo Alto Networks",
              category: "firewall",
              migrationReadiness: "preparation_needed",
              confidence: "medium",
              vmCount: 0,
              vms: [],
            },
          ],
          total: 2,
          page: 2,
          pageCount: 2,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const appliances = await listAllCollectionAppliances(agentApi, "col-1");
    expect(appliances).toHaveLength(2);
    expect(appliances[0]?.confidence).toBe(75);
    expect(appliances[0]?.vms[0]?.matchedRuleCount).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toContain(
      "/collections/col-1/appliances?page=1",
    );
  });

  it("loads unmatched VMs from GET /collections/{id}/rule-evidences", async () => {
    const fetchMock = vi.fn<FetchFn>(async () =>
      jsonResponse({
        virtualMachines: [
          {
            id: "vm-1",
            name: "a",
            ruleEvaluation: {
              unmatchedRuleCount: 9,
              missingDataRuleCount: 9,
            },
          },
          { id: "vm-2", name: "b" },
        ],
        total: 2,
        page: 1,
        pageCount: 1,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await listCollectionUnmatchedVms(agentApi, "col-1");
    expect(result.unmatchedVmCount).toBe(2);
    expect(result.unmatchedVms[0]?.ruleEvaluation).toEqual({
      unmatchedRuleCount: 9,
      missingDataRuleCount: 9,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/collections/col-1/rule-evidences"),
      { cache: "no-store" },
    );
    expect(fetchMock.mock.calls[0]?.[0]).toContain("byExpression=");
    expect(fetchMock.mock.calls[0]?.[0]).toContain("matchingRuleCount");
  });

  it("loads group appliances from GET /groups/{id}/appliances", async () => {
    const fetchMock = vi.fn<FetchFn>(async () =>
      jsonResponse({ appliances: [], total: 0, page: 1, pageCount: 1 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await listAllGroupAppliances(agentApi, "group-1");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/groups/group-1/appliances"),
      { cache: "no-store" },
    );
  });

  it("lists VMs that matched a specific rule", () => {
    const rule = {
      id: "sig-1",
      name: "Cisco Identity Services Engine (ISE)",
      vendor: "Cisco",
      category: "Identity / access",
      osv_verdict: "unknown" as const,
      max_confidence: "high" as const,
      kind: "default" as const,
      active: true,
      min_matched: 1,
      conditions: [],
    };
    const vms = listVmsMatchingApplianceRule(
      [
        {
          name: "Cisco Identity Services Engine (ISE)",
          vendor: "Cisco",
          version: "",
          confidence: 75,
          vmCount: 1,
          vms: [
            {
              id: "vm-1",
              name: "testo-1-testvm1",
              matchingRules: [
                { ruleId: "sig-1", name: "Cisco ISE product signature" },
              ],
            },
          ],
        },
      ],
      rule,
    );
    expect(vms).toEqual([{ id: "vm-1", name: "testo-1-testvm1" }]);
  });

  it("builds per-rule VM counts from matching rules on each VM", () => {
    const counts = buildRuleMatchingVmCounts([
      {
        name: "Cisco Identity Services Engine (ISE)",
        vendor: "Cisco",
        version: "",
        confidence: 75,
        vmCount: 2,
        vms: [
          {
            id: "vm-1",
            name: "vm-a",
            matchingRules: [
              { ruleId: "sig-1", name: "Cisco ISE product signature" },
              { ruleId: "sig-2", name: "Cisco ISE annotation signature" },
            ],
          },
          {
            id: "vm-2",
            name: "vm-b",
            matchingRules: [
              { ruleId: "sig-1", name: "Cisco ISE product signature" },
            ],
          },
        ],
      },
    ]);
    expect(counts.get("sig-1")).toBe(2);
    expect(counts.get("sig-2")).toBe(1);
  });

  it("falls back to appliance family keys when VMs have no matching rules", () => {
    const counts = buildRuleMatchingVmCounts([
      {
        ruleId: "9",
        name: "F5 BIG-IP",
        vendor: "F5",
        version: "",
        confidence: 75,
        vmCount: 3,
        vms: [
          { id: "vm-1", name: "a" },
          { id: "vm-2", name: "b" },
          { id: "vm-3", name: "c" },
        ],
      },
    ]);
    expect(counts.get("9")).toBe(3);
    expect(counts.get("F5 BIG-IP")).toBe(3);
  });

  it("uses vmCount when appliance has no VM rows", () => {
    const counts = buildRuleMatchingVmCounts([
      {
        ruleId: "9",
        name: "F5 BIG-IP",
        vendor: "F5",
        version: "",
        confidence: 75,
        vmCount: 3,
        vms: [],
      },
    ]);
    expect(counts.get("9")).toBe(3);
    expect(counts.get("F5 BIG-IP")).toBe(3);
  });
});
