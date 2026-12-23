import {
  APPLIANCE_RULE_OSV_VERDICTS,
  type ApplianceRule,
  type ApplianceRuleCondition,
  type ApplianceRuleMaxConfidence,
  type ApplianceRuleOsvVerdict,
  type ApplianceRuleRequest,
} from "./applianceRulesApi";

export type RuleConditionField =
  | "vapp_product"
  | "annotation"
  | "name"
  | "guest_id"
  | "os_tools"
  | "disk_geometry_mib"
  | "nic_count"
  | "nested_hv";

export type GuestOsRuleConditionField = "guest_id" | "os_tools";

export function isGuestOsRuleConditionField(
  field: RuleConditionField,
): field is GuestOsRuleConditionField {
  return field === "guest_id" || field === "os_tools";
}

export type RuleConditionOperator =
  | "contains"
  | "equals"
  | "regex"
  | ">"
  | ">="
  | "<"
  | "<=";

export interface RuleConditionFormState {
  /** Stable React key for in-form condition rows (not sent to the API). */
  clientKey: string;
  field: RuleConditionField;
  operator: RuleConditionOperator;
  value: string;
  geometryMode: "exact" | "superset";
  toleranceMib: number;
}

export function newRuleConditionFormState(
  partial?: Partial<
    Pick<
      RuleConditionFormState,
      "field" | "operator" | "value" | "geometryMode" | "toleranceMib"
    >
  >,
): RuleConditionFormState {
  return {
    clientKey: crypto.randomUUID(),
    field: partial?.field ?? "vapp_product",
    operator: partial?.operator ?? "contains",
    value: partial?.value ?? "",
    geometryMode: partial?.geometryMode ?? "exact",
    toleranceMib: partial?.toleranceMib ?? 0,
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

/** Built-in / agent rule vendor strings that differ from create-form options. */
const RULE_VENDOR_ALIASES: Record<string, string> = {
  "Dell EMC": "Dell Technologies",
};

/** Built-in / agent rule categories that differ from create-form options. */
const RULE_CATEGORY_ALIASES: Record<string, string> = {
  Storage: "Storage / backup / data protection",
  Management: "Virtualization management",
};

export function coerceVendorForForm(vendor: string): string {
  const trimmed = vendor.trim();
  if (!trimmed) {
    return "";
  }
  if ((APPLIANCE_VENDOR_OPTIONS as readonly string[]).includes(trimmed)) {
    return trimmed;
  }
  return RULE_VENDOR_ALIASES[trimmed] ?? trimmed;
}

export function coerceCategoryForForm(category: string): string {
  const trimmed = category.trim();
  if (!trimmed) {
    return "";
  }
  if ((APPLIANCE_CATEGORY_OPTIONS as readonly string[]).includes(trimmed)) {
    return trimmed;
  }
  return RULE_CATEGORY_ALIASES[trimmed] ?? trimmed;
}

/** Ensures FormSelect can show values from cloned or built-in rules. */
export function selectOptionsWithValue(
  base: { value: string; label: string }[],
  value: string | undefined,
): { value: string; label: string }[] {
  const trimmed = value?.trim();
  if (!trimmed || base.some((option) => option.value === trimmed)) {
    return base;
  }
  return [...base, { value: trimmed, label: trimmed }];
}

export const RULE_CONDITION_FIELD_OPTIONS: {
  value: RuleConditionField;
  label: string;
}[] = [
  { value: "vapp_product", label: "Product name" },
  { value: "annotation", label: "VM annotation" },
  { value: "name", label: "VM name" },
  { value: "guest_id", label: "Configured guest OS" },
  { value: "os_tools", label: "OS reported by VMware Tools" },
  { value: "disk_geometry_mib", label: "Disk size (MiB)" },
  { value: "nic_count", label: "Network adapter count" },
  { value: "nested_hv", label: "Nested virtualization" },
];

/**
 * Left-hand identifiers in stored expressions. These match legacy built-in rules
 * (`Name`, `NICCount`, …) and resolve on current agents via expression tags or
 * struct field names. Condition `name` in the API payload stays snake_case.
 */
const EXPRESSION_LHS_BY_FIELD: Record<RuleConditionField, string> = {
  vapp_product: "Name",
  annotation: "Annotation",
  name: "Name",
  guest_id: "GuestID",
  os_tools: "os_tools",
  disk_geometry_mib: "disk_geometry",
  nic_count: "NICCount",
  nested_hv: "NestedHVEnabled",
};

function expressionAttributeForField(field: RuleConditionField): string {
  return EXPRESSION_LHS_BY_FIELD[field];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Strip leading agent inline flag groups and map supported flags for JS validation. */
function stripAgentInlineRegexFlags(pattern: string): {
  source: string;
  flags: string;
} {
  let source = pattern;
  const flagSet = new Set<string>();
  while (true) {
    const group = /^\(\?([a-z]+)\)/.exec(source);
    if (!group) {
      break;
    }
    for (const char of group[1]) {
      if (char === "i" || char === "m" || char === "s") {
        flagSet.add(char);
      }
    }
    source = source.slice(group[0].length);
  }
  const flags = ["i", "m", "s"].filter((flag) => flagSet.has(flag)).join("");
  return { source, flags };
}

/**
 * Best-effort syntax check for patterns stored in `Field ~ /pattern/`. The agent
 * accepts inline `(?i)` / `(?m)` / `(?s)` groups; they are normalized to
 * JavaScript `RegExp` flags before validating. Unsupported inline flags are
 * stripped without failing validation.
 */
export function isValidAgentRegexPattern(pattern: string): boolean {
  const trimmed = pattern.trim();
  if (!trimmed) {
    return false;
  }
  const { source, flags } = stripAgentInlineRegexFlags(trimmed);
  try {
    RegExp(source, flags);
    return true;
  } catch {
    return false;
  }
}

const KNOWN_CONDITION_FIELDS = new Set<string>([
  "vapp_product",
  "annotation",
  "name",
  "guest_id",
  "os_tools",
  "nic_count",
  "nested_hv",
]);

export function guestOsSelectOptionsForRuleField(
  field: GuestOsRuleConditionField,
  options: { osConfigs: string[]; osTools: string[] },
  selectedValue: string | undefined,
): { value: string; label: string }[] {
  const values = [
    ...new Set(
      (field === "guest_id" ? options.osConfigs : options.osTools).filter(
        Boolean,
      ),
    ),
  ].sort((a, b) => a.localeCompare(b));
  const base = [
    { value: "", label: "Select guest operating system" },
    ...values.map((os) => ({ value: os, label: os })),
  ];
  return selectOptionsWithValue(base, selectedValue);
}

function isRuleConditionField(name: string): name is RuleConditionField {
  return KNOWN_CONDITION_FIELDS.has(name);
}

function defaultOperatorForField(
  field: RuleConditionField,
): RuleConditionOperator {
  return field === "disk_geometry_mib" ||
    field === "nic_count" ||
    field === "nested_hv"
    ? "equals"
    : "contains";
}

function parseNicCountOperator(
  expressionOperator: string,
): RuleConditionOperator | null {
  if (expressionOperator === "=") {
    return "equals";
  }
  if (["<", "<=", ">", ">="].includes(expressionOperator)) {
    return expressionOperator as RuleConditionOperator;
  }
  return null;
}

/** Chars escaped by {@link escapeRegex} when building a literal "contains" condition. */
const LITERAL_CONTAINS_ESCAPE_CHARS = /[.*+?^${}()|[\]\\]/;

/**
 * Reverses {@link escapeRegex} only. Returns null when the pattern uses other
 * regex syntax (e.g. `\b`), so callers can treat the condition as full regex.
 */
function unescapeLiteralContainsPattern(pattern: string): string | null {
  let result = "";
  for (let i = 0; i < pattern.length; i++) {
    const char = pattern[i];
    if (char === "\\") {
      if (i + 1 >= pattern.length) {
        return null;
      }
      const next = pattern[++i];
      if (next === "/") {
        result += "/";
        continue;
      }
      if (!LITERAL_CONTAINS_ESCAPE_CHARS.test(next)) {
        return null;
      }
      result += next;
      continue;
    }
    if (LITERAL_CONTAINS_ESCAPE_CHARS.test(char)) {
      return null;
    }
    result += char;
  }
  return result;
}

/** Agent accepts `/pattern/` only (no trailing `i`); use `(?i)` for case-insensitive contains. */
function parseContainsExpression(expression: string): { value: string } | null {
  const legacy = /^(\w+)\s*~\s*\/(.+)\/i$/.exec(expression);
  if (legacy) {
    const value = unescapeLiteralContainsPattern(legacy[2]);
    return value !== null ? { value } : null;
  }
  const modern = /^(\w+)\s*~\s*\/\(\?i\)(.*)\/$/.exec(expression);
  if (modern) {
    const value = unescapeLiteralContainsPattern(modern[2]);
    return value !== null ? { value } : null;
  }
  return null;
}

const LEGACY_SLASH_I_EXPRESSION = /^(\w+)\s*~\s*\/(.+)\/i$/;

/** Legacy `Field ~ /PATTERN/i` with regex syntax (not a literal contains value). */
function parseLegacySlashIRegexValue(expression: string): string | null {
  const legacy = LEGACY_SLASH_I_EXPRESSION.exec(expression);
  if (!legacy) {
    return null;
  }
  if (unescapeLiteralContainsPattern(legacy[2]) !== null) {
    return null;
  }
  return `(?i)${legacy[2]}`;
}

/** Maps expression conditions back into form fields when the shape is recognized. */
export function parseExpressionToConditionForm(
  condition: ApplianceRuleCondition,
): RuleConditionFormState {
  const field = isRuleConditionField(condition.name)
    ? condition.name
    : condition.name === "disk_geometry"
      ? "disk_geometry_mib"
      : "annotation";

  if (condition.function?.disk_geometry) {
    return newRuleConditionFormState({
      field: "disk_geometry_mib",
      operator: "equals",
      value: condition.function.disk_geometry.disks.join(", "),
      geometryMode: condition.function.disk_geometry.mode,
      toleranceMib: condition.function.disk_geometry.tolerance_mib,
    });
  }

  if (condition.function) {
    return newRuleConditionFormState({
      field,
      operator: defaultOperatorForField(field),
      value: "",
    });
  }

  const expression = condition.expression?.trim() ?? "";
  if (!expression) {
    return newRuleConditionFormState({
      field,
      operator: defaultOperatorForField(field),
      value: "",
    });
  }

  if (field === "nic_count") {
    const numericMatch = /^\w+\s*(>=|<=|=|>|<)\s*(\d+)$/.exec(expression);
    if (numericMatch) {
      const operator = parseNicCountOperator(numericMatch[1]);
      if (operator) {
        return newRuleConditionFormState({
          field,
          operator,
          value: numericMatch[2],
        });
      }
    }
  }

  if (field === "nested_hv") {
    const booleanMatch = /^\w+\s*=\s*(true|false)$/i.exec(expression);
    if (booleanMatch) {
      return newRuleConditionFormState({
        field,
        operator: "equals",
        value: booleanMatch[1].toLowerCase(),
      });
    }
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
      operator:
        defaultOperatorForField(field) === "equals" ? "equals" : "contains",
      value: contains.value,
    });
  }

  const legacySlashIRegex = parseLegacySlashIRegexValue(expression);
  if (legacySlashIRegex) {
    return newRuleConditionFormState({
      field,
      operator:
        defaultOperatorForField(field) === "equals" ? "equals" : "regex",
      value: legacySlashIRegex,
    });
  }

  const regexMatch = /^\w+\s*~\s*\/(.*)\/$/.exec(expression);
  if (regexMatch) {
    return newRuleConditionFormState({
      field,
      operator:
        defaultOperatorForField(field) === "equals" ? "equals" : "regex",
      value: regexMatch[1],
    });
  }

  return newRuleConditionFormState({
    field,
    operator: defaultOperatorForField(field),
    value: expression,
  });
}

export function ruleRequestToFormState(
  request: ApplianceRuleRequest,
): CreateRuleFormState {
  return {
    applianceName: request.name,
    category: coerceCategoryForForm(request.category),
    vendor: coerceVendorForForm(request.vendor),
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
  const attribute = expressionAttributeForField(field);
  if (field === "nic_count") {
    const numericOperator = [">", ">=", "<", "<="].includes(operator)
      ? operator
      : "=";
    return `${attribute} ${numericOperator} ${trimmed}`;
  }
  if (field === "nested_hv") {
    return `${attribute} = ${trimmed}`;
  }
  if (operator === "equals") {
    return `${attribute} = '${trimmed.replace(/'/g, "''")}'`;
  }
  if (operator === "regex") {
    return `${attribute} ~ /${trimmed.replace(/\//g, "\\/")}/`;
  }
  return `${attribute} ~ /(?i)${escapeRegex(trimmed).replace(/\//g, "\\/")}/`;
}

export function buildRuleRequestFromForm(
  form: CreateRuleFormState,
): ApplianceRuleRequest {
  const conditions = form.conditions.map((condition) => {
    if (condition.field === "disk_geometry_mib") {
      return {
        name: "disk_geometry",
        function: {
          name: "disk_geometry",
          disk_geometry: {
            disks: condition.value
              .split(/[,\s]+/)
              .filter(Boolean)
              .map(Number),
            mode: condition.geometryMode,
            tolerance_mib: condition.toleranceMib,
          },
        },
      };
    }

    return {
      name: condition.field,
      expression: buildExpression(
        condition.field,
        condition.operator,
        condition.value,
      ),
    };
  });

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
  if (
    !parsed.osv_verdict ||
    !APPLIANCE_RULE_OSV_VERDICTS.includes(parsed.osv_verdict)
  ) {
    throw new Error(
      "osv_verdict must be blocked, conditional, supported, or unknown.",
    );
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
