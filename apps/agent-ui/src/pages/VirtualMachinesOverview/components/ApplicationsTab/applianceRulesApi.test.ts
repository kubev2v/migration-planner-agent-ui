import { describe, expect, it, vi } from "vitest";
import {
  createApplianceRule,
  listApplianceRules,
  mapApplianceRuleFromApi,
} from "./applianceRulesApi";

describe("applianceRulesApi", () => {
  const agentApi = {
    configuration: { basePath: "http://localhost/agent/api/v2" },
  } as never;

  it("loads rules from GET /appliances/rules", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        rules: [
          {
            id: "1",
            name: "F5 BIG-IP Virtual Edition",
            vendor: "F5",
            category: "Load balancing / ADC",
            osvVerdict: "supported",
            confidence: "high",
            kind: "default",
            active: true,
            minMatched: 1,
            conditions: [
              { name: "vapp_product", expression: "Name ~ /BIG-IP/i" },
            ],
          },
        ],
      }),
    } as Response);

    const rules = await listApplianceRules(agentApi);
    expect(rules).toHaveLength(1);
    expect(rules[0]?.name).toBe("F5 BIG-IP Virtual Edition");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost/agent/api/v2/appliances/rules",
      { cache: "no-store" },
    );

    fetchMock.mockRestore();
  });

  it("maps camelCase API rules to internal shape", () => {
    const rule = mapApplianceRuleFromApi({
      id: "2",
      name: "Test",
      vendor: "V",
      category: "C",
      osvVerdict: "unknown",
      confidence: "medium",
      kind: "custom",
      active: false,
      minMatched: 2,
      conditions: [{ name: "name", expression: "Name = 'x'" }],
    });
    expect(rule.max_confidence).toBe("medium");
    expect(rule.osv_verdict).toBe("unknown");
    expect(rule.active).toBe(false);
    expect(rule.min_matched).toBe(2);
  });

  it("creates a rule via POST /appliances/rules", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        id: "99",
        name: "Custom rule",
        vendor: "E2E",
        category: "Firewall / NGFW",
        osv_verdict: "unknown",
        max_confidence: "high",
        kind: "custom",
        min_matched: 1,
        conditions: [{ name: "annotation", expression: "Annotation ~ /fw/i" }],
      }),
    } as Response);

    const created = await createApplianceRule(agentApi, {
      name: "Custom rule",
      vendor: "E2E",
      category: "Firewall / NGFW",
      osv_verdict: "unknown",
      max_confidence: "high",
      min_matched: 1,
      conditions: [{ name: "annotation", expression: "Annotation ~ /fw/i" }],
    });

    expect(created.kind).toBe("custom");
    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(init?.method).toBe("POST");
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body.osvVerdict).toBe("unknown");
    expect(body.confidence).toBe("high");

    fetchMock.mockRestore();
  });
});
