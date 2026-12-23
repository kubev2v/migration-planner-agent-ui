import { css } from "@emotion/css";
import { yupResolver } from "@hookform/resolvers/yup";
import {
  NumberInputFormGroup,
  SelectFormGroup,
  TextInputFormGroup,
} from "@openshift-migration-advisor/shared-components";
import {
  Button,
  Content,
  ExpandableSection,
  Form,
  FormGroup,
  Grid,
  GridItem,
  Stack,
  StackItem,
  Title,
  Tooltip,
} from "@patternfly/react-core";
import { HelpIcon, PlusCircleIcon, TrashIcon } from "@patternfly/react-icons";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  FormProvider,
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import * as yup from "yup";
import { useGetVMFilterOptionsQuery } from "../../store/api/vmsEndpoints";
import { APPLIANCE_RULE_OSV_VERDICT_OPTIONS } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleDisplay";
import {
  APPLIANCE_CATEGORY_OPTIONS,
  APPLIANCE_VENDOR_OPTIONS,
  buildRuleRequestFromForm,
  type CreateRuleFormState,
  guestOsSelectOptionsForRuleField,
  isGuestOsRuleConditionField,
  isValidAgentRegexPattern,
  newRuleConditionFormState,
  RULE_CONDITION_FIELD_OPTIONS,
  type RuleConditionField,
  type RuleConditionOperator,
  ruleRequestToFormState,
  selectOptionsWithValue,
} from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleRequestBuilder";
import {
  APPLIANCE_RULE_OSV_VERDICTS,
  type ApplianceRuleMaxConfidence,
  type ApplianceRuleOsvVerdict,
  type ApplianceRuleRequest,
} from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRulesApi";
import { GuestOsRuleConditionSelect } from "./GuestOsRuleConditionSelect";

const REQUIRED_FIELD_ERROR = "Enter a value for this required field.";
const CONFIDENCE_LEVELS: ApplianceRuleMaxConfidence[] = [
  "low",
  "medium",
  "high",
];
const CONDITION_FIELDS: RuleConditionField[] = RULE_CONDITION_FIELD_OPTIONS.map(
  ({ value }) => value,
);
const CONDITION_OPERATORS: RuleConditionOperator[] = [
  "contains",
  "equals",
  "regex",
  ">",
  ">=",
  "<",
  "<=",
];

const conditionSchema = yup.object({
  clientKey: yup.string().required(),
  field: yup
    .mixed<RuleConditionField>()
    .oneOf(CONDITION_FIELDS, "Select a condition field.")
    .required("Select a condition field."),
  operator: yup
    .mixed<RuleConditionOperator>()
    .oneOf(CONDITION_OPERATORS, "Select an operator.")
    .required("Select an operator."),
  value: yup
    .string()
    .trim()
    .required("Enter a value or remove this rule condition.")
    .test("valid-regex", "Enter a valid regular expression.", function (value) {
      if (this.parent.operator !== "regex" || !value) {
        return true;
      }
      return isValidAgentRegexPattern(value);
    })
    .test(
      "valid-disk-sizes",
      "Enter one or more positive disk sizes in MiB, separated by commas.",
      function (value) {
        if (this.parent.field !== "disk_geometry_mib" || !value) {
          return true;
        }
        const diskSizes = value.split(/[,\s]+/).filter(Boolean);
        return (
          diskSizes.length > 0 &&
          diskSizes.every((diskSize) => {
            const size = Number(diskSize);
            return (
              Number.isInteger(size) &&
              size > 0 &&
              size >= Number(this.parent.toleranceMib ?? 0)
            );
          })
        );
      },
    )
    .test(
      "valid-nic-count",
      "Enter a non-negative whole number of network adapters.",
      function (value) {
        return (
          this.parent.field !== "nic_count" || !value || /^\d+$/.test(value)
        );
      },
    )
    .test(
      "valid-nested-virtualization",
      "Select whether nested virtualization is enabled.",
      function (value) {
        return (
          this.parent.field !== "nested_hv" ||
          !value ||
          value === "true" ||
          value === "false"
        );
      },
    ),
  geometryMode: yup
    .mixed<"exact" | "superset">()
    .oneOf(["exact", "superset"])
    .required(),
  toleranceMib: yup.number().min(0).required(),
});

const createApplianceRuleFormSchema = yup.object({
  applianceName: yup.string().trim().required(REQUIRED_FIELD_ERROR),
  category: yup.string().required(REQUIRED_FIELD_ERROR),
  vendor: yup.string().required(REQUIRED_FIELD_ERROR),
  conditions: yup
    .array()
    .of(conditionSchema)
    .min(1, "Add at least one rule condition.")
    .test(
      "unique-condition-fields",
      "Each condition field can only be used once.",
      function (conditions) {
        if (!conditions) {
          return true;
        }
        const seen = new Set<RuleConditionField>();
        const duplicateIndex = conditions.findIndex((condition) => {
          if (seen.has(condition.field)) {
            return true;
          }
          seen.add(condition.field);
          return false;
        });
        return (
          duplicateIndex < 0 ||
          this.createError({
            path: `conditions.${duplicateIndex}.field`,
            message: "Each condition field can only be used once.",
          })
        );
      },
    )
    .required("Add at least one rule condition."),
  minMatched: yup
    .number()
    .typeError("Enter a whole number.")
    .integer("Enter a whole number.")
    .min(1, "Enter a number of at least 1.")
    .required(REQUIRED_FIELD_ERROR)
    .test(
      "within-condition-count",
      "Enter a number no greater than the number of conditions.",
      function (value) {
        const conditions = this.parent.conditions;
        return (
          value === undefined ||
          !Array.isArray(conditions) ||
          value <= conditions.length
        );
      },
    ),
  maxConfidence: yup
    .mixed<ApplianceRuleMaxConfidence>()
    .oneOf(CONFIDENCE_LEVELS, "Select a confidence level.")
    .required("Select a confidence level."),
  osvVerdict: yup
    .mixed<ApplianceRuleOsvVerdict>()
    .oneOf(APPLIANCE_RULE_OSV_VERDICTS, "Select a migration readiness verdict.")
    .required("Select a migration readiness verdict."),
});

type CreateApplianceRuleFormValues = yup.InferType<
  typeof createApplianceRuleFormSchema
>;

interface CreateApplianceRuleFormProps {
  initialRequest: ApplianceRuleRequest;
  isLoading: boolean;
  submitLabel?: string;
  onCancel: () => void;
  onSubmit: (request: ApplianceRuleRequest) => Promise<void>;
}

const CATEGORY_OPTIONS = [
  { value: "", label: "Select category" },
  ...APPLIANCE_CATEGORY_OPTIONS.map((value) => ({ value, label: value })),
];

const VENDOR_OPTIONS = [
  { value: "", label: "Select vendor" },
  ...APPLIANCE_VENDOR_OPTIONS.map((value) => ({ value, label: value })),
];

const CONDITION_FIELD_OPTIONS = RULE_CONDITION_FIELD_OPTIONS.map(
  ({ value, label }) => ({ value, label }),
);

const OPERATOR_OPTIONS = [
  { value: "contains", label: "Contains" },
  { value: "equals", label: "Exact match" },
  { value: "regex", label: "Matches regular expression (advanced)" },
];

const NUMERIC_OPERATOR_OPTIONS = [
  { value: "equals", label: "Exact match" },
  { value: ">", label: "Greater than" },
  { value: ">=", label: "Greater than or equal to" },
  { value: "<", label: "Less than" },
  { value: "<=", label: "Less than or equal to" },
];

const CONFIDENCE_OPTIONS = [
  { value: "", label: "Select confidence" },
  { value: "low", label: "Low (25%)" },
  { value: "medium", label: "Medium (50%)" },
  { value: "high", label: "High (75%)" },
];

const OSV_VERDICT_OPTIONS = [
  { value: "", label: "Select migration readiness" },
  ...APPLIANCE_RULE_OSV_VERDICT_OPTIONS,
];

const formStyles = {
  sectionDivider: css`
    border-block-start: 1px solid var(--pf-t--global--border--color--default);
    padding-top: var(--pf-t--global--spacer--md);
  `,
  conditionRow: css`
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--pf-t--global--spacer--md);
  `,
  conditionRowMain: css`
    flex: 1;
    min-width: 0;
  `,
  conditionExpandContent: css`
    padding: var(--pf-t--global--spacer--md) 0 var(--pf-t--global--spacer--sm)
      var(--pf-t--global--spacer--2xl);
  `,
  conditionValueField: css`
    margin-top: var(--pf-t--global--spacer--md);
  `,
  narrowFieldGroup: css`
    max-width: 56.25rem;
  `,
  conditionsIntro: css`
    margin-top: var(--pf-t--global--spacer--sm);
  `,
};

function getConditionLabel(field: RuleConditionField): string {
  return (
    RULE_CONDITION_FIELD_OPTIONS.find((option) => option.value === field)
      ?.label ?? field
  );
}

function getConditionHelpText(operator: RuleConditionOperator): string {
  switch (operator) {
    case ">":
      return "Matches a value greater than the number entered.";
    case ">=":
      return "Matches a value greater than or equal to the number entered.";
    case "<":
      return "Matches a value less than the number entered.";
    case "<=":
      return "Matches a value less than or equal to the number entered.";
    case "equals":
      return "Matches the whole value exactly.";
    case "regex":
      return "Enter a regular expression. Matching is case-sensitive unless the expression says otherwise.";
    default:
      return "Matches text anywhere in the value. Matching ignores capitalization.";
  }
}

function getConditionValueHelpText(
  field: RuleConditionField,
  operator: RuleConditionOperator,
): string {
  if (field === "disk_geometry_mib") {
    return "Enter one or more disk sizes in MiB, separated by commas.";
  }
  if (field === "nic_count") {
    return "Enter the exact number of network adapters.";
  }
  if (field === "nested_hv") {
    return "Choose whether nested virtualization is enabled.";
  }
  if (field === "guest_id" && operator === "equals") {
    return "Matches the guest OS set on the VM in vSphere (configuration), which may be a generic value.";
  }
  if (field === "os_tools" && operator === "equals") {
    return "Matches the guest OS reported by VMware Tools when tools are installed and reporting.";
  }
  return getConditionHelpText(operator);
}

function getConditionPlaceholder(field: RuleConditionField): string {
  if (field === "vapp_product") {
    return "PA-VM";
  }
  if (field === "disk_geometry_mib") {
    return "For example, 102400, 512000";
  }
  if (field === "nic_count") {
    return "For example, 2";
  }
  return "Enter a value";
}

export const CreateApplianceRuleForm: React.FC<
  CreateApplianceRuleFormProps
> = ({
  initialRequest,
  isLoading,
  submitLabel = "Create rule",
  onCancel,
  onSubmit,
}) => {
  const formMethods = useForm<CreateApplianceRuleFormValues>({
    resolver: yupResolver(createApplianceRuleFormSchema),
    mode: "onTouched",
    defaultValues: ruleRequestToFormState(initialRequest),
  });
  const { fields, append, remove } = useFieldArray({
    control: formMethods.control,
    name: "conditions",
  });
  const conditions = useWatch({
    control: formMethods.control,
    name: "conditions",
  });
  const categoryValue = useWatch({
    control: formMethods.control,
    name: "category",
  });
  const vendorValue = useWatch({
    control: formMethods.control,
    name: "vendor",
  });
  const categoryOptions = useMemo(
    () => selectOptionsWithValue(CATEGORY_OPTIONS, categoryValue),
    [categoryValue],
  );
  const vendorOptions = useMemo(
    () => selectOptionsWithValue(VENDOR_OPTIONS, vendorValue),
    [vendorValue],
  );
  const { data: vmFilterOptions } = useGetVMFilterOptionsQuery();
  const guestOsFilterLists = useMemo(
    () => ({
      osConfigs: vmFilterOptions?.osConfigs ?? [],
      osTools: vmFilterOptions?.osTools ?? [],
    }),
    [vmFilterOptions?.osConfigs, vmFilterOptions?.osTools],
  );
  const [expandedConditions, setExpandedConditions] = useState<
    Record<string, boolean>
  >({});
  const resetForm = formMethods.reset;

  useEffect(() => {
    resetForm(ruleRequestToFormState(initialRequest));
    setExpandedConditions({});
  }, [initialRequest, resetForm]);

  const handleFormSubmit = async (values: CreateApplianceRuleFormValues) => {
    await onSubmit(buildRuleRequestFromForm(values as CreateRuleFormState));
  };

  const minimumMatches = formMethods.watch("minMatched") || 1;

  return (
    <FormProvider {...formMethods}>
      <Form
        noValidate
        id="add-appliance-rule-form"
        onSubmit={formMethods.handleSubmit(handleFormSubmit)}
      >
        <Stack hasGutter>
          <StackItem>
            <Title headingLevel="h2" size="xl">
              General information
            </Title>
          </StackItem>
          <StackItem>
            <Grid hasGutter>
              <GridItem span={12}>
                <TextInputFormGroup
                  label="Appliance name"
                  id="rule-name"
                  name="applianceName"
                  isRequired
                  helpText="For example, Palo Alto Networks VM-Series NGFW."
                />
              </GridItem>
              <GridItem md={6}>
                <SelectFormGroup
                  label="Category"
                  id="rule-category"
                  name="category"
                  isRequired
                  options={categoryOptions}
                />
              </GridItem>
              <GridItem md={6}>
                <SelectFormGroup
                  label="Vendor"
                  id="rule-vendor"
                  name="vendor"
                  isRequired
                  options={vendorOptions}
                />
              </GridItem>
            </Grid>
          </StackItem>

          <StackItem>
            <Title headingLevel="h2" size="xl">
              Rule conditions
            </Title>
            <Content component="p" className={formStyles.conditionsIntro}>
              Add rule conditions from a known appliance VM. Product names and
              annotations are useful starting points. Include another condition
              if you use a VM name.
            </Content>
          </StackItem>

          {fields.map((field, index) => {
            const condition = conditions?.[index] ?? field;
            const selectedField = condition.field as RuleConditionField;
            const selectedOperator =
              condition.operator as RuleConditionOperator;
            const isGuestOsField = isGuestOsRuleConditionField(selectedField);
            const useGuestOsPicker =
              isGuestOsField && selectedOperator === "equals";
            const isOperatorDisabled = selectedField === "nested_hv";
            const conditionTitle = `Rule condition ${index + 1}: ${getConditionLabel(selectedField)}`;
            const isExpanded = expandedConditions[field.id] ?? true;

            return (
              <StackItem key={field.id}>
                <div className={formStyles.sectionDivider}>
                  <div className={formStyles.conditionRow}>
                    <div className={formStyles.conditionRowMain}>
                      <ExpandableSection
                        toggleText={conditionTitle}
                        isExpanded={isExpanded}
                        onToggle={(_event, nextExpanded) =>
                          setExpandedConditions((current) => ({
                            ...current,
                            [field.id]: nextExpanded,
                          }))
                        }
                      >
                        <div className={formStyles.conditionExpandContent}>
                          <Grid hasGutter>
                            <GridItem md={6}>
                              <SelectFormGroup
                                label="Field"
                                id={`rule-condition-field-${index}`}
                                name={`conditions.${index}.field`}
                                isRequired
                                options={CONDITION_FIELD_OPTIONS}
                                onValueChange={(value) => {
                                  const nextField = value as RuleConditionField;
                                  const nextIsGuestOs =
                                    isGuestOsRuleConditionField(nextField);
                                  const currentIsGuestOs =
                                    isGuestOsRuleConditionField(selectedField);
                                  const nextIsStrict =
                                    nextField === "nested_hv" ||
                                    nextField === "nic_count" ||
                                    nextField === "disk_geometry_mib";
                                  const currentIsStrict =
                                    selectedField === "disk_geometry_mib" ||
                                    selectedField === "nic_count" ||
                                    selectedField === "nested_hv";

                                  if (nextIsStrict) {
                                    formMethods.setValue(
                                      `conditions.${index}.operator`,
                                      "equals",
                                      { shouldValidate: true },
                                    );
                                  } else if (
                                    nextIsGuestOs &&
                                    !currentIsGuestOs
                                  ) {
                                    formMethods.setValue(
                                      `conditions.${index}.operator`,
                                      "equals",
                                      { shouldValidate: true },
                                    );
                                  } else if (
                                    !nextIsStrict &&
                                    !nextIsGuestOs &&
                                    (currentIsStrict || currentIsGuestOs)
                                  ) {
                                    formMethods.setValue(
                                      `conditions.${index}.operator`,
                                      "contains",
                                      { shouldValidate: true },
                                    );
                                  }

                                  if (nextField === "nested_hv") {
                                    formMethods.setValue(
                                      `conditions.${index}.value`,
                                      "true",
                                      { shouldValidate: true },
                                    );
                                  } else if (
                                    !(nextIsGuestOs && currentIsGuestOs)
                                  ) {
                                    formMethods.setValue(
                                      `conditions.${index}.value`,
                                      "",
                                      { shouldValidate: true },
                                    );
                                  }
                                }}
                              />
                            </GridItem>
                            {selectedField === "disk_geometry_mib" ? null : (
                              <GridItem md={6}>
                                <SelectFormGroup
                                  label="Operator"
                                  id={`rule-condition-operator-${index}`}
                                  name={`conditions.${index}.operator`}
                                  options={
                                    selectedField === "nic_count"
                                      ? NUMERIC_OPERATOR_OPTIONS
                                      : isOperatorDisabled
                                        ? [
                                            {
                                              value: "equals",
                                              label: "Exact match",
                                            },
                                          ]
                                        : OPERATOR_OPTIONS
                                  }
                                  isDisabled={isOperatorDisabled}
                                />
                              </GridItem>
                            )}
                          </Grid>
                          <div className={formStyles.conditionValueField}>
                            {selectedField === "nested_hv" ? (
                              <SelectFormGroup
                                label="Value"
                                id={`rule-condition-value-${index}`}
                                name={`conditions.${index}.value`}
                                isRequired
                                options={[
                                  { value: "", label: "Select a value" },
                                  { value: "true", label: "Enabled" },
                                  { value: "false", label: "Disabled" },
                                ]}
                                helpText={getConditionValueHelpText(
                                  selectedField,
                                  selectedOperator,
                                )}
                              />
                            ) : useGuestOsPicker ? (
                              <GuestOsRuleConditionSelect
                                label="Guest operating system"
                                id={`rule-condition-value-${index}`}
                                name={`conditions.${index}.value`}
                                isRequired
                                options={guestOsSelectOptionsForRuleField(
                                  selectedField,
                                  guestOsFilterLists,
                                  condition.value,
                                )}
                                helpText={getConditionValueHelpText(
                                  selectedField,
                                  selectedOperator,
                                )}
                              />
                            ) : isGuestOsField ? (
                              <TextInputFormGroup
                                label="Value"
                                id={`rule-condition-value-${index}`}
                                name={`conditions.${index}.value`}
                                isRequired
                                placeholder={getConditionPlaceholder(
                                  selectedField,
                                )}
                                helpText={getConditionValueHelpText(
                                  selectedField,
                                  selectedOperator,
                                )}
                              />
                            ) : selectedField === "nic_count" ? (
                              <NumberInputFormGroup
                                label="Value"
                                id={`rule-condition-value-${index}`}
                                name={`conditions.${index}.value`}
                                min={0}
                                isRequired
                                placeholder={getConditionPlaceholder(
                                  selectedField,
                                )}
                                helpText={getConditionValueHelpText(
                                  selectedField,
                                  selectedOperator,
                                )}
                              />
                            ) : (
                              <TextInputFormGroup
                                label={
                                  selectedField === "disk_geometry_mib"
                                    ? "Disk size (MiB)"
                                    : "Value"
                                }
                                id={`rule-condition-value-${index}`}
                                name={`conditions.${index}.value`}
                                isRequired
                                placeholder={getConditionPlaceholder(
                                  selectedField,
                                )}
                                helpText={getConditionValueHelpText(
                                  selectedField,
                                  selectedOperator,
                                )}
                              />
                            )}
                          </div>
                        </div>
                      </ExpandableSection>
                    </div>
                    <Button
                      type="button"
                      variant="plain"
                      icon={<TrashIcon />}
                      aria-label={`Remove rule condition ${index + 1}`}
                      isDisabled={fields.length === 1 || isLoading}
                      onClick={() => {
                        const remainingCount = fields.length - 1;
                        remove(index);
                        if (
                          formMethods.getValues("minMatched") > remainingCount
                        ) {
                          formMethods.setValue("minMatched", remainingCount, {
                            shouldValidate: true,
                          });
                        }
                      }}
                    />
                  </div>
                </div>
              </StackItem>
            );
          })}

          <StackItem>
            <div className={formStyles.sectionDivider}>
              <Button
                type="button"
                variant="link"
                isInline
                icon={<PlusCircleIcon />}
                onClick={() => append(newRuleConditionFormState())}
                isDisabled={isLoading}
              >
                Add rule condition
              </Button>
            </div>
          </StackItem>

          <StackItem>
            <div className={formStyles.narrowFieldGroup}>
              <NumberInputFormGroup
                label="Minimum conditions to match"
                id="rule-minimum-matches"
                name="minMatched"
                valueAsNumber
                isRequired
                labelHelp={
                  <Tooltip content="At least this many conditions must match before the rule identifies a potential appliance.">
                    <Button
                      type="button"
                      variant="plain"
                      icon={<HelpIcon />}
                      aria-label="About minimum conditions to match"
                    />
                  </Tooltip>
                }
                helpText={`At least ${minimumMatches} of ${fields.length} condition${fields.length === 1 ? "" : "s"} above must match to identify a potential appliance.`}
                min={1}
                max={Math.max(1, fields.length)}
              />
            </div>
          </StackItem>

          <StackItem>
            <Grid hasGutter className={formStyles.narrowFieldGroup}>
              <GridItem md={6}>
                <SelectFormGroup
                  label="Confidence"
                  id="rule-confidence"
                  name="maxConfidence"
                  isRequired
                  options={CONFIDENCE_OPTIONS}
                  helpText="Choose the confidence assigned when this rule matches a VM."
                />
              </GridItem>
              <GridItem md={6}>
                <SelectFormGroup
                  label="Migration readiness"
                  id="rule-osv-verdict"
                  name="osvVerdict"
                  isRequired
                  options={OSV_VERDICT_OPTIONS}
                  helpText="Stored as osv_verdict in the API: blocked, conditional, supported, or unknown."
                />
              </GridItem>
            </Grid>
          </StackItem>

          <StackItem>
            <FormGroup isActionGroup>
              <Button
                form="add-appliance-rule-form"
                type="submit"
                variant="primary"
                isLoading={isLoading}
                isDisabled={isLoading}
              >
                {submitLabel}
              </Button>
              <Button
                type="button"
                variant="link"
                onClick={onCancel}
                isDisabled={isLoading}
              >
                Cancel
              </Button>
            </FormGroup>
          </StackItem>
        </Stack>
      </Form>
    </FormProvider>
  );
};

CreateApplianceRuleForm.displayName = "CreateApplianceRuleForm";
