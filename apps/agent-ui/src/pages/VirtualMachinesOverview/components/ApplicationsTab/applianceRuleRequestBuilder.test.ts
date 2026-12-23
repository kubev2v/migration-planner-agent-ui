import { describe, expect, it } from "vitest";
import {
  formatRuleConditionDetail,
  formatRuleMatchRequirement,
  getRuleDisplayName,
} from "./applianceRuleDisplay";
import {
  buildExpression,
  buildRuleRequestFromForm,
  isValidAgentRegexPattern,
  parseExpressionToConditionForm,
  parseRuleRequestJson,
  ruleRequestToFormState,
  selectOptionsWithValue,
} from "./applianceRuleRequestBuilder";
import type { ApplianceRule } from "./applianceRulesApi";

describe("applianceRuleRequestBuilder", () => {
  it("parses contains expressions back into form fields", () => {
    const parsed = parseExpressionToConditionForm({
      name: "vapp_product",
      expression: "Name ~ /PA-VM/i",
    });
    expect(parsed.field).toBe("vapp_product");
    expect(parsed.operator).toBe("contains");
    expect(parsed.value).toBe("PA-VM");
  });

  it("parses equals expressions back into form fields", () => {
    const parsed = parseExpressionToConditionForm({
      name: "annotation",
      expression: "Annotation = 'Cisco ISE'",
    });
    expect(parsed.field).toBe("annotation");
    expect(parsed.operator).toBe("equals");
    expect(parsed.value).toBe("Cisco ISE");
  });

  it("parses nic_count equality expressions using form operator equals", () => {
    const parsed = parseExpressionToConditionForm({
      name: "nic_count",
      expression: "nic_count = 8",
    });
    expect(parsed.field).toBe("nic_count");
    expect(parsed.operator).toBe("equals");
    expect(parsed.value).toBe("8");
  });

  it("round-trips nic_count conditions through buildExpression", () => {
    const expression = buildExpression("nic_count", "equals", "8");
    expect(expression).toBe("NICCount = 8");
    const parsed = parseExpressionToConditionForm({
      name: "nic_count",
      expression,
    });
    expect(parsed.operator).toBe("equals");
    expect(parsed.value).toBe("8");
  });

  it("parses legacy NICCount expressions from built-in rules", () => {
    const parsed = parseExpressionToConditionForm({
      name: "nic_count",
      expression: "NICCount = 8",
    });
    expect(parsed.field).toBe("nic_count");
    expect(parsed.operator).toBe("equals");
    expect(parsed.value).toBe("8");
  });

  it("builds contains expressions accepted by the agent parser", () => {
    expect(buildExpression("vapp_product", "contains", "NAbox")).toBe(
      "Name ~ /(?i)NAbox/",
    );
    expect(buildExpression("vapp_product", "equals", "PowerStore VSA")).toBe(
      "Name = 'PowerStore VSA'",
    );
    expect(buildExpression("annotation", "contains", "fw")).toBe(
      "Annotation ~ /(?i)fw/",
    );
    expect(buildExpression("name", "contains", "vm")).toBe("Name ~ /(?i)vm/");
  });

  it("round-trips form conditions through buildExpression", () => {
    const expression = buildExpression("guest_id", "contains", "vmnix");
    expect(expression).toBe("GuestID ~ /(?i)vmnix/");
    const parsed = parseExpressionToConditionForm({
      name: "guest_id",
      expression,
    });
    expect(parsed.field).toBe("guest_id");
    expect(parsed.operator).toBe("contains");
    expect(parsed.value).toBe("vmnix");
  });

  it("round-trips configured guest OS and VMware Tools OS conditions", () => {
    const configOs = "Other Linux (64-bit)";
    const configExpression = buildExpression("guest_id", "equals", configOs);
    expect(configExpression).toBe(`GuestID = '${configOs}'`);
    expect(
      parseExpressionToConditionForm({
        name: "guest_id",
        expression: configExpression,
      }),
    ).toMatchObject({
      field: "guest_id",
      operator: "equals",
      value: configOs,
    });

    const toolsExpression = buildExpression("os_tools", "contains", "photon");
    expect(toolsExpression).toBe("os_tools ~ /(?i)photon/");
    expect(
      ruleRequestToFormState({
        name: "Photon appliance",
        vendor: "VMware",
        category: "Firewall / NGFW",
        osv_verdict: "unknown",
        max_confidence: "medium",
        min_matched: 1,
        conditions: [
          { name: "os_tools", expression: "os_tools ~ /(?i)photon/" },
        ],
      }).conditions[0],
    ).toMatchObject({
      field: "os_tools",
      operator: "contains",
      value: "photon",
    });
    expect(
      buildRuleRequestFromForm(
        ruleRequestToFormState({
          name: "Photon appliance",
          vendor: "VMware",
          category: "Firewall / NGFW",
          osv_verdict: "unknown",
          max_confidence: "medium",
          min_matched: 1,
          conditions: [{ name: "os_tools", expression: toolsExpression }],
        }),
      ).conditions[0],
    ).toEqual({ name: "os_tools", expression: toolsExpression });
  });

  it("accepts agent regex patterns that use a (?i) prefix", () => {
    expect(isValidAgentRegexPattern("(?i)\\bcacti")).toBe(true);
    expect(isValidAgentRegexPattern("PA-VM")).toBe(true);
    expect(isValidAgentRegexPattern("(?i")).toBe(false);
    expect(isValidAgentRegexPattern("(?im)(?s)\\bcacti")).toBe(true);
    expect(isValidAgentRegexPattern("(?u)\\bcacti")).toBe(true);
  });

  it("round-trips contains values that include a slash", () => {
    const expression = buildExpression("annotation", "contains", "foo/bar");
    expect(expression).toBe("Annotation ~ /(?i)foo\\/bar/");
    const parsed = parseExpressionToConditionForm({
      name: "annotation",
      expression,
    });
    expect(parsed.operator).toBe("contains");
    expect(parsed.value).toBe("foo/bar");
    expect(
      buildRuleRequestFromForm(
        ruleRequestToFormState({
          name: "Slash test",
          vendor: "Cisco",
          category: "Firewall / NGFW",
          osv_verdict: "unknown",
          max_confidence: "high",
          min_matched: 1,
          conditions: [{ name: "annotation", expression }],
        }),
      ).conditions[0]?.expression,
    ).toBe(expression);
  });

  it("parses legacy /pattern/i regex forms into modern regex values", () => {
    const parsed = parseExpressionToConditionForm({
      name: "annotation",
      expression: "Annotation ~ /\\bcacti/i",
    });
    expect(parsed.operator).toBe("regex");
    expect(parsed.value).toBe("(?i)\\bcacti");
    expect(buildExpression("annotation", "regex", parsed.value)).toBe(
      "Annotation ~ /(?i)\\bcacti/",
    );
  });

  it("parses regex metacharacters as regex, not literal contains", () => {
    const expression = "Annotation ~ /(?i)\\bcacti/";
    const parsed = parseExpressionToConditionForm({
      name: "annotation",
      expression,
    });
    expect(parsed.operator).toBe("regex");
    expect(parsed.value).toBe("(?i)\\bcacti");
    expect(buildExpression("annotation", "regex", parsed.value)).toBe(
      expression,
    );
  });

  it("round-trips regex conditions through form state", () => {
    const request = {
      name: "Cacti",
      vendor: "Cisco",
      category: "Firewall / NGFW",
      osv_verdict: "unknown" as const,
      max_confidence: "high" as const,
      min_matched: 1,
      conditions: [
        { name: "annotation", expression: "Annotation ~ /(?i)\\bcacti/" },
      ],
    };
    const state = ruleRequestToFormState(request);
    expect(state.conditions[0]?.operator).toBe("regex");
    expect(state.conditions[0]?.value).toBe("(?i)\\bcacti");
    expect(buildRuleRequestFromForm(state).conditions[0]?.expression).toBe(
      "Annotation ~ /(?i)\\bcacti/",
    );
  });

  it("returns stored expressions verbatim for rule condition detail", () => {
    expect(
      formatRuleConditionDetail({
        name: "vapp_product",
        expression: "Name ~ /PA-VM/i",
      }),
    ).toBe("Name ~ /PA-VM/i");
    expect(
      formatRuleConditionDetail({
        name: "annotation",
        expression: "Annotation ~ /(?i)\\bcacti/",
      }),
    ).toBe("Annotation ~ /(?i)\\bcacti/");
  });

  it("derives built-in rule display names from appliance family and condition", () => {
    expect(
      getRuleDisplayName({
        name: "Cisco Identity Services Engine (ISE)",
        vendor: "Cisco",
        category: "Identity / access",
        osv_verdict: "unknown",
        max_confidence: "high",
        kind: "default",
        active: true,
        min_matched: 1,
        conditions: [{ name: "vapp_product", expression: "Name ~ /ISE/i" }],
      }),
    ).toBe("Cisco ISE product signature");
    expect(
      getRuleDisplayName({
        name: "Palo Alto Networks VM-Series NGFW",
        vendor: "Palo Alto Networks",
        category: "Firewall / NGFW",
        osv_verdict: "unknown",
        max_confidence: "high",
        kind: "custom",
        active: true,
        min_matched: 1,
        conditions: [{ name: "vapp_product", expression: "Name ~ /PA-VM/i" }],
      }),
    ).toBe("Palo Alto Networks VM-Series NGFW");
  });

  it("formats min_matched requirement copy", () => {
    const rule: ApplianceRule = {
      name: "Example",
      vendor: "Vendor",
      category: "Cat",
      osv_verdict: "unknown",
      max_confidence: "high",
      kind: "custom",
      active: true,
      min_matched: 2,
      conditions: [
        { name: "vapp_product", expression: "Name ~ /a/i" },
        { name: "annotation", expression: "Annotation ~ /b/i" },
      ],
    };
    expect(formatRuleMatchRequirement(rule)).toBe(
      "At least 2 of 2 conditions must match.",
    );
    expect(
      formatRuleMatchRequirement({
        ...rule,
        min_matched: 1,
        conditions: [{ name: "vapp_product", expression: "Name ~ /a/i" }],
      }),
    ).toBe("At least 1 of 1 condition must match.");
  });

  it("maps built-in vendor and category strings into form select values", () => {
    const state = ruleRequestToFormState({
      name: "Dell PowerStore VSA",
      vendor: "Dell EMC",
      category: "Storage",
      osv_verdict: "unknown",
      max_confidence: "high",
      min_matched: 1,
      conditions: [{ name: "vapp_product", expression: "vapp_product ~ /a/" }],
    });
    expect(state.vendor).toBe("Dell Technologies");
    expect(state.category).toBe("Storage / backup / data protection");
  });

  it("adds unknown select values so cloned rules display category and vendor", () => {
    const base = [
      { value: "", label: "Select category" },
      { value: "Firewall / NGFW", label: "Firewall / NGFW" },
    ];
    expect(
      selectOptionsWithValue(base, "Migration tooling").map((o) => o.value),
    ).toEqual(["", "Firewall / NGFW", "Migration tooling"]);
    expect(selectOptionsWithValue(base, "Firewall / NGFW")).toBe(base);
  });

  it("maps rule requests to editable form state", () => {
    const state = ruleRequestToFormState({
      name: "Palo Alto Networks VM-Series NGFW",
      vendor: "Palo Alto Networks",
      category: "Firewall / NGFW",
      osv_verdict: "unknown",
      max_confidence: "high",
      min_matched: 1,
      conditions: [{ name: "vapp_product", expression: "Name ~ /PA-VM/i" }],
    });
    expect(state.applianceName).toBe("Palo Alto Networks VM-Series NGFW");
    expect(state.conditions[0]?.field).toBe("vapp_product");
    expect(state.conditions[0]?.operator).toBe("contains");
    expect(state.conditions[0]?.value).toBe("PA-VM");
    expect(state.conditions[0]?.clientKey).toBeTruthy();
    expect(state.osvVerdict).toBe("unknown");
  });

  it("requires a valid osv_verdict when parsing JSON", () => {
    expect(() =>
      parseRuleRequestJson(
        JSON.stringify({
          name: "Test",
          vendor: "Cisco",
          category: "Firewall / NGFW",
          max_confidence: "high",
          min_matched: 1,
          conditions: [
            { name: "vapp_product", expression: "vapp_product ~ /a/" },
          ],
        }),
      ),
    ).toThrow(/osv_verdict/);
  });
});
