import type {
  ApplianceRule,
  ApplianceRuleCondition,
  ApplianceRuleMaxConfidence,
  ApplianceRuleOsvVerdict,
  ApplianceRuleRequest,
} from "./applianceRulesApi";

export type RuleConditionField =
  | "vapp_product"
  | "annotation"
  | "name"
  | "guest_id";

export type RuleConditionOperator = "contains" | "equals";

export interface RuleConditionFormState {
  /** Stable React key for in-form condition rows (not sent to the API). */
  clientKey: string;
  field: RuleConditionField;
  operator: RuleConditionOperator;
  value: string;
}

export function newRuleConditionFormState(
  partial?: Partial<
    Pick<RuleConditionFormState, "field" | "operator" | "value">
  >,
): RuleConditionFormState {
  return {
    clientKey: crypto.randomUUID(),
    field: partial?.field ?? "vapp_product",
    operator: partial?.operator ?? "contains",
    value: partial?.value ?? "",
  };
}

export interface CreateRuleFormState {
  applianceName: string;
  category: string;
  vendor: string;
  conditions: RuleConditionFormState[];
  minMatched: number;
  maxConfidence: ApplianceRuleMaxConfidence;
  osvVerdict: ApplianceRuleOsvVerdict;
}

export const APPLIANCE_CATEGORY_OPTIONS = [
  "Firewall / NGFW",
  "Identity / access",
  "Load balancing / ADC",
  "Storage / backup / data protection",
  "Virtualization management",
  "Unified communications",
] as const;

export const APPLIANCE_VENDOR_OPTIONS = [
  "Cisco",
  "Dell Technologies",
  "F5",
  "Fortinet",
  "Palo Alto Networks",
  "VMware",
] as const;

export const RULE_CONDITION_FIELD_OPTIONS: {
  value: RuleConditionField;
  label: string;
}[] = [
  { value: "vapp_product", label: "Product name" },
  { value: "annotation", label: "Annotation" },
  { value: "name", label: "VM name" },
  { value: "guest_id", label: "Guest ID" },
];

const FIELD_TO_EXPRESSION_ATTRIBUTE: Record<RuleConditionField, string> = {
  vapp_product: "Name",
  annotation: "Annotation",
  name: "Name",
  guest_id: "GuestID",
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const KNOWN_CONDITION_FIELDS = new Set<string>([
  "vapp_product",
  "annotation",
  "name",
  "guest_id",
]);

function isRuleConditionField(name: string): name is RuleConditionField {
  return KNOWN_CONDITION_FIELDS.has(name);
}

function unescapeRegexPattern(pattern: string): string {
  return pattern.replace(/\\(.)/g, "$1");
}

/** Agent accepts `/pattern/` only (no trailing `i`); use `(?i)` for case-insensitive contains. */
function parseContainsExpression(expression: string): { value: string } | null {
  const legacy = /^(\w+)\s*~\s*\/(.+)\/i$/.exec(expression);
  if (legacy) {
    return { value: unescapeRegexPattern(legacy[2]) };
  }
  const modern = /^(\w+)\s*~\s*\/\(\?i\)(.*)\/$/.exec(expression);
  if (modern) {
    return { value: unescapeRegexPattern(modern[2]) };
  }
  const plain = /^(\w+)\s*~\s*\/(.+)\/$/.exec(expression);
  if (plain) {
    return { value: unescapeRegexPattern(plain[2]) };
  }
  return null;
}

/** Maps expression conditions back into form fields when the shape is recognized. */
export function parseExpressionToConditionForm(
  condition: ApplianceRuleCondition,
): RuleConditionFormState {
  const field = isRuleConditionField(condition.name)
    ? condition.name
    : "annotation";

  if (condition.function) {
    return newRuleConditionFormState({ field, value: "" });
  }

  const expression = condition.expression?.trim() ?? "";
  if (!expression) {
    return newRuleConditionFormState({ field, value: "" });
  }

  const equalsMatch = /^(\w+)\s*=\s*'((?:[^']|'')*)'/.exec(expression);
  if (equalsMatch) {
    return newRuleConditionFormState({
      field,
      operator: "equals",
      value: equalsMatch[2].replace(/''/g, "'"),
    });
  }

  const contains = parseContainsExpression(expression);
  if (contains) {
    return newRuleConditionFormState({
      field,
      operator: "contains",
      value: contains.value,
    });
  }

  return {
    clientKey: crypto.randomUUID(),
    field,
    operator: "contains",
    value: expression,
  };
}

export function ruleRequestToFormState(
  request: ApplianceRuleRequest,
): CreateRuleFormState {
  return {
    applianceName: request.name,
    category: request.category,
    vendor: request.vendor,
    minMatched: Number(request.min_matched) || 1,
    maxConfidence: request.max_confidence,
    osvVerdict: request.osv_verdict,
    conditions: request.conditions.map((condition) =>
      parseExpressionToConditionForm(condition),
    ),
  };
}

export function buildExpression(
  field: RuleConditionField,
  operator: RuleConditionOperator,
  value: string,
): string {
  const trimmed = value.trim();
  const attribute = FIELD_TO_EXPRESSION_ATTRIBUTE[field];
  if (operator === "equals") {
    return `${attribute} = '${trimmed.replace(/'/g, "''")}'`;
  }
  return `${attribute} ~ /(?i)${escapeRegex(trimmed)}/`;
}

export function buildRuleRequestFromForm(
  form: CreateRuleFormState,
): ApplianceRuleRequest {
  const conditions = form.conditions.map((condition) => ({
    name: condition.field,
    expression: buildExpression(
      condition.field,
      condition.operator,
      condition.value,
    ),
  }));

  return {
    name: form.applianceName.trim(),
    vendor: form.vendor.trim(),
    category: form.category.trim(),
    osv_verdict: form.osvVerdict,
    max_confidence: form.maxConfidence,
    min_matched: form.minMatched,
    conditions,
  };
}

export const DEFAULT_CREATE_RULE_JSON = `{
  "name": "",
  "vendor": "",
  "category": "",
  "osv_verdict": "unknown",
  "max_confidence": "high",
  "min_matched": 1,
  "conditions": [
    {
      "name": "vapp_product",
      "expression": "Name ~ /(?i)PA-VM/"
    }
  ]
}`;

export function parseRuleRequestJson(jsonText: string): ApplianceRuleRequest {
  const parsed = JSON.parse(jsonText) as ApplianceRuleRequest;
  if (!parsed.name?.trim()) {
    throw new Error("Rule name is required.");
  }
  if (!parsed.vendor?.trim()) {
    throw new Error("Vendor is required.");
  }
  if (!parsed.category?.trim()) {
    throw new Error("Category is required.");
  }
  if (!Array.isArray(parsed.conditions) || parsed.conditions.length === 0) {
    throw new Error("At least one condition is required.");
  }
  return parsed;
}

export function ruleToEditableJson(rule: ApplianceRuleRequest): string {
  const { ...body } = rule;
  return JSON.stringify(body, null, 2);
}

export function applianceRuleToRequest(
  rule: ApplianceRule,
): ApplianceRuleRequest {
  return {
    name: rule.name,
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
