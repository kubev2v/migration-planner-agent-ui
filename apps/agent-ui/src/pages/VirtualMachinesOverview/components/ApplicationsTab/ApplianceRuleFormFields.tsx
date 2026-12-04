import {
  Button,
  Form,
  FormGroup,
  FormHelperText,
  FormSelect,
  FormSelectOption,
  Grid,
  GridItem,
  NumberInput,
  Stack,
  StackItem,
  TextInput,
  Title,
} from "@patternfly/react-core";
import { TrashIcon } from "@patternfly/react-icons";
import type React from "react";
import { useCallback } from "react";
import {
  APPLIANCE_CATEGORY_OPTIONS,
  APPLIANCE_VENDOR_OPTIONS,
  type CreateRuleFormState,
  newRuleConditionFormState,
  RULE_CONDITION_FIELD_OPTIONS,
} from "./applianceRuleRequestBuilder";

interface ApplianceRuleFormFieldsProps {
  form: CreateRuleFormState;
  onChange: (next: CreateRuleFormState) => void;
}

export const ApplianceRuleFormFields: React.FC<
  ApplianceRuleFormFieldsProps
> = ({ form, onChange }) => {
  const updateCondition = useCallback(
    (
      index: number,
      patch: Partial<CreateRuleFormState["conditions"][number]>,
    ) => {
      onChange({
        ...form,
        conditions: form.conditions.map((entry, entryIndex) =>
          entryIndex === index ? { ...entry, ...patch } : entry,
        ),
      });
    },
    [form, onChange],
  );

  return (
    <Stack hasGutter>
      <StackItem>
        <Title headingLevel="h2" size="xl">
          General information
        </Title>
      </StackItem>
      <StackItem>
        <Form>
          <FormGroup label="Appliance name" isRequired fieldId="appliance-name">
            <TextInput
              id="appliance-name"
              value={form.applianceName}
              onChange={(_event, value) =>
                onChange({ ...form, applianceName: value })
              }
              placeholder="For example, Palo Alto Networks VM-Series NGFW."
            />
          </FormGroup>
          <Grid hasGutter>
            <GridItem md={6}>
              <FormGroup label="Category" isRequired fieldId="rule-category">
                <FormSelect
                  id="rule-category"
                  value={form.category}
                  onChange={(_event, value) =>
                    onChange({ ...form, category: value })
                  }
                >
                  <FormSelectOption value="" label="Select category" />
                  {APPLIANCE_CATEGORY_OPTIONS.map((option) => (
                    <FormSelectOption
                      key={option}
                      value={option}
                      label={option}
                    />
                  ))}
                </FormSelect>
              </FormGroup>
            </GridItem>
            <GridItem md={6}>
              <FormGroup label="Vendor" isRequired fieldId="rule-vendor">
                <FormSelect
                  id="rule-vendor"
                  value={form.vendor}
                  onChange={(_event, value) =>
                    onChange({ ...form, vendor: value })
                  }
                >
                  <FormSelectOption value="" label="Select vendor" />
                  {APPLIANCE_VENDOR_OPTIONS.map((option) => (
                    <FormSelectOption
                      key={option}
                      value={option}
                      label={option}
                    />
                  ))}
                </FormSelect>
              </FormGroup>
            </GridItem>
          </Grid>
        </Form>
      </StackItem>

      <StackItem>
        <Title headingLevel="h2" size="xl">
          Rule conditions
        </Title>
        <FormHelperText>
          Add rule conditions from a known appliance VM. Product names and
          annotations are useful starting points. Include another condition if
          you use a VM name.
        </FormHelperText>
      </StackItem>

      {form.conditions.map((condition, index) => (
        <StackItem key={condition.clientKey}>
          <Title headingLevel="h3" size="md">
            {`Rule condition ${index + 1}: ${RULE_CONDITION_FIELD_OPTIONS.find((item) => item.value === condition.field)?.label ?? condition.field}`}
          </Title>
          <Form>
            <Grid hasGutter>
              <GridItem md={4}>
                <FormGroup label="Field" isRequired fieldId={`field-${index}`}>
                  <FormSelect
                    id={`field-${index}`}
                    value={condition.field}
                    onChange={(_event, value) =>
                      updateCondition(index, {
                        field:
                          value as CreateRuleFormState["conditions"][number]["field"],
                      })
                    }
                  >
                    {RULE_CONDITION_FIELD_OPTIONS.map((option) => (
                      <FormSelectOption
                        key={option.value}
                        value={option.value}
                        label={option.label}
                      />
                    ))}
                  </FormSelect>
                </FormGroup>
              </GridItem>
              <GridItem md={4}>
                <FormGroup
                  label="Operator"
                  isRequired
                  fieldId={`operator-${index}`}
                >
                  <FormSelect
                    id={`operator-${index}`}
                    value={condition.operator}
                    onChange={(_event, value) =>
                      updateCondition(index, {
                        operator:
                          value as CreateRuleFormState["conditions"][number]["operator"],
                      })
                    }
                  >
                    <FormSelectOption value="contains" label="Contains" />
                    <FormSelectOption value="equals" label="Equals" />
                  </FormSelect>
                </FormGroup>
              </GridItem>
              <GridItem md={4}>
                <FormGroup label="Value" isRequired fieldId={`value-${index}`}>
                  <TextInput
                    id={`value-${index}`}
                    value={condition.value}
                    onChange={(_event, value) =>
                      updateCondition(index, { value })
                    }
                  />
                  <FormHelperText>
                    Matches text anywhere in the value. Matching ignores
                    capitalization.
                  </FormHelperText>
                </FormGroup>
              </GridItem>
            </Grid>
            {form.conditions.length > 1 ? (
              <Button
                variant="link"
                icon={<TrashIcon />}
                onClick={() =>
                  onChange({
                    ...form,
                    conditions: form.conditions.filter(
                      (entry) => entry.clientKey !== condition.clientKey,
                    ),
                  })
                }
              >
                Remove condition
              </Button>
            ) : null}
          </Form>
        </StackItem>
      ))}

      <StackItem>
        <Button
          variant="link"
          onClick={() =>
            onChange({
              ...form,
              conditions: [
                ...form.conditions,
                newRuleConditionFormState({ field: "annotation" }),
              ],
            })
          }
        >
          + Add rule condition
        </Button>
      </StackItem>

      <StackItem>
        <Form>
          <FormGroup
            label="Minimum conditions to match"
            isRequired
            fieldId="min-matched"
          >
            <NumberInput
              inputName="min-matched"
              inputAriaLabel="Minimum conditions to match"
              value={form.minMatched}
              min={1}
              max={Math.max(1, form.conditions.length)}
              onChange={(event) => {
                const next = Number((event.target as HTMLInputElement).value);
                onChange({
                  ...form,
                  minMatched: Number.isFinite(next) ? next : 1,
                });
              }}
            />
            <FormHelperText>
              At least {form.minMatched} of the {form.conditions.length}{" "}
              condition
              {form.conditions.length === 1 ? "" : "s"} above must match to
              identify a potential appliance.
            </FormHelperText>
          </FormGroup>
          <FormGroup label="Confidence" isRequired fieldId="rule-confidence">
            <FormSelect
              id="rule-confidence"
              value={form.maxConfidence}
              onChange={(_event, value) =>
                onChange({
                  ...form,
                  maxConfidence: value as CreateRuleFormState["maxConfidence"],
                })
              }
            >
              <FormSelectOption value="" label="Select confidence" />
              <FormSelectOption value="high" label="High" />
              <FormSelectOption value="medium" label="Medium" />
              <FormSelectOption value="low" label="Low" />
            </FormSelect>
            <FormHelperText>
              Sets the maximum confidence this rule can assign when it matches.
            </FormHelperText>
          </FormGroup>
        </Form>
      </StackItem>
    </Stack>
  );
};

ApplianceRuleFormFields.displayName = "ApplianceRuleFormFields";
