import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentApiClient } from "../../../../api/agentApi";
import {
  detectCollectionAppliances,
  listCollectionAppliances,
  listGroupAppliances,
} from "./appliancesApi";

const agentApi = {
  configuration: { basePath: "http://localhost/agent/api/v2" },
} as AgentApiClient;

type FetchFn = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

function jsonResponse(data: unknown, init?: Partial<Response>): Response {
  return {
    ok: init?.ok ?? true,
    status: init?.status ?? 200,
    statusText: init?.statusText ?? "OK",
    json: async () => data,
  } as Response;
}

describe("appliancesApi", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("loads collection appliances from GET /collections/{id}/appliances", async () => {
    const fetchMock = vi.fn<FetchFn>(async () =>
      jsonResponse([
        {
          name: "F5 BIG-IP",
          vendor: "F5",
          version: "16.1",
          ruleConfidence: 3,
          vmCount: 1,
          vms: [
            {
              id: "vm-1",
              name: "lb-01",
              computedConfidence: 3,
              matchedRuleCount: 2,
            },
          ],
        },
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const appliances = await listCollectionAppliances(agentApi, "col-1");
    expect(appliances).toHaveLength(1);
    expect(appliances[0]?.name).toBe("F5 BIG-IP");
    expect(appliances[0]?.confidence).toBe(75);
    expect(appliances[0]?.vms[0]?.matchedRuleCount).toBe(2);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost/agent/api/v2/collections/col-1/appliances",
      { cache: "no-store" },
    );
  });

  it("accepts a wrapped appliances list payload", async () => {
    const fetchMock = vi.fn<FetchFn>(async () =>
      jsonResponse({
        appliances: [
          {
            name: "NetScaler",
            vendor: "Citrix",
            version: "12",
            ruleConfidence: 2,
            vmCount: 1,
            vms: [{ id: "vm-9", name: "adc-01" }],
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const appliances = await listCollectionAppliances(agentApi, "col-1");
    expect(appliances).toHaveLength(1);
    expect(appliances[0]?.name).toBe("NetScaler");
  });

  it("POSTs detection with Content-Type and optional filter body", async () => {
    const fetchMock = vi.fn<FetchFn>(async (_url, init) => {
      if (init?.method === "POST") {
        return jsonResponse({
          detected: [],
          undetectedVmCount: 2,
          undetectedVms: [
            { id: "vm-1", name: "a" },
            { id: "vm-2", name: "b" },
          ],
        });
      }
      throw new Error("unexpected method");
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await detectCollectionAppliances(agentApi, "col-1");
    expect(result.undetectedVmCount).toBe(2);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
    expect(init?.body).toBeUndefined();
  });

  it("POSTs detection with filterExpression when scoped", async () => {
    const fetchMock = vi.fn<FetchFn>(async () =>
      jsonResponse({
        detected: [],
        undetectedVmCount: 0,
        undetectedVms: [],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await detectCollectionAppliances(agentApi, "col-1", "name = 'web'");
    const init = fetchMock.mock.calls[0]?.[1];
    expect(init?.body).toBe(
      JSON.stringify({ filterExpression: "name = 'web'" }),
    );
  });

  it("falls back to GET list when POST detection returns 404", async () => {
    const fetchMock = vi.fn<FetchFn>(async (_url, init) => {
      if (init?.method === "POST") {
        return jsonResponse(
          { error: "not found" },
          { ok: false, status: 404, statusText: "Not Found" },
        );
      }
      return jsonResponse([
        {
          name: "NetScaler",
          vendor: "Citrix",
          version: "12",
          ruleConfidence: 2,
          vmCount: 1,
          vms: [{ id: "vm-9", name: "adc-01" }],
        },
      ]);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await detectCollectionAppliances(agentApi, "col-1");
    expect(result.appliances).toHaveLength(1);
    expect(result.undetectedVmCount).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("loads group appliances from GET /groups/{id}/appliances", async () => {
    const fetchMock = vi.fn<FetchFn>(async () =>
      jsonResponse({ appliances: [] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await listGroupAppliances(agentApi, "group-1");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost/agent/api/v2/groups/group-1/appliances",
      { cache: "no-store" },
    );
  });
});