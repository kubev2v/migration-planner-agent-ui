import { yupResolver } from "@hookform/resolvers/yup";
import { TextAreaFormGroup } from "@openshift-migration-advisor/shared-components";
import {
  Button,
  Form,
  FormGroup,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import { HelpIcon } from "@patternfly/react-icons";
import type React from "react";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import * as yup from "yup";
import {
  APPLIANCE_RULE_OSV_VERDICTS,
  type ApplianceRuleMaxConfidence,
} from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRulesApi";

const REQUIRED_FIELD_ERROR = "Enter a value for this required field.";
const CONDITION_VALUE_ERROR = "Enter a value or remove this rule condition.";
const CONFIDENCE_LEVELS: ApplianceRuleMaxConfidence[] = [
  "low",
  "medium",
  "high",
];

interface CreateApplianceRuleJsonFormProps {
  initialJson: string;
  isHelpOpen: boolean;
  isLoading: boolean;
  onCancel: () => void;
  onHelpToggle: () => void;
  onSubmit: (ruleDefinition: string) => Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateRuleDefinition(value: unknown): string[] {
  if (!isRecord(value)) {
    return ["Rule definition must be a JSON object."];
  }

  const errors: string[] = [];
  if (!hasText(value.name)) {
    errors.push(`name: ${REQUIRED_FIELD_ERROR}`);
  }
  if (!hasText(value.category)) {
    errors.push(`category: ${REQUIRED_FIELD_ERROR}`);
  }
  if (!hasText(value.vendor)) {
    errors.push(`vendor: ${REQUIRED_FIELD_ERROR}`);
  }
  const maxConfidence = value.max_confidence;
  if (
    typeof maxConfidence !== "string" ||
    !CONFIDENCE_LEVELS.includes(maxConfidence as ApplianceRuleMaxConfidence)
  ) {
    errors.push("max_confidence: Select a confidence level.");
  }

  if (!Array.isArray(value.conditions) || value.conditions.length === 0) {
    errors.push(`conditions[0]: ${CONDITION_VALUE_ERROR}`);
  } else {
    value.conditions.forEach((condition, index) => {
      const conditionRecord = isRecord(condition) ? condition : null;
      const functionValue = conditionRecord?.function;
      const functionRecord = isRecord(functionValue) ? functionValue : null;
      const hasExpression = hasText(conditionRecord?.expression);
      const hasFunction = hasText(functionRecord?.name);
      if (
        !conditionRecord ||
        !hasText(conditionRecord.name) ||
        (!hasExpression && !hasFunction)
      ) {
        errors.push(`conditions[${index}]: ${CONDITION_VALUE_ERROR}`);
      }
    });
  }

  const osvVerdict = value.osv_verdict;
  if (
    typeof osvVerdict !== "string" ||
    !APPLIANCE_RULE_OSV_VERDICTS.includes(
      osvVerdict as (typeof APPLIANCE_RULE_OSV_VERDICTS)[number],
    )
  ) {
    errors.push(
      "osv_verdict: Must be blocked, conditional, supported, or unknown.",
    );
  }

  const conditionCount = Array.isArray(value.conditions)
    ? value.conditions.length
    : 0;
  if (
    !Number.isInteger(value.min_matched) ||
    Number(value.min_matched) < 1 ||
    (conditionCount > 0 && Number(value.min_matched) > conditionCount)
  ) {
    errors.push(
      "min_matched: Enter a number from 1 through the number of conditions.",
    );
  }

  return errors;
}

const createRuleJsonSchema = yup.object({
  ruleDefinition: yup
    .string()
    .required("Rule definition must be valid JSON.")
    .test("valid-rule-definition", function (jsonText) {
      if (!jsonText?.trim()) {
        return true;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(jsonText);
      } catch {
        return this.createError({
          message: "Rule definition must be valid JSON.",
        });
      }

      const errors = validateRuleDefinition(parsed);
      return (
        errors.length === 0 || this.createError({ message: errors.join(" ") })
      );
    }),
});

type CreateRuleJsonFormValues = yup.InferType<typeof createRuleJsonSchema>;

export const CreateApplianceRuleJsonForm: React.FC<
  CreateApplianceRuleJsonFormProps
> = ({
  initialJson,
  isHelpOpen,
  isLoading,
  onCancel,
  onHelpToggle,
  onSubmit,
}) => {
  const formMethods = useForm<CreateRuleJsonFormValues>({
    resolver: yupResolver(createRuleJsonSchema),
    mode: "onChange",
    defaultValues: { ruleDefinition: initialJson },
  });
  const { reset } = formMethods;

  useEffect(() => {
    reset({ ruleDefinition: initialJson });
  }, [initialJson, reset]);

  const handleFormSubmit = ({ ruleDefinition }: CreateRuleJsonFormValues) =>
    onSubmit(ruleDefinition);

  return (
    <FormProvider {...formMethods}>
      <Form
        noValidate
        id="add-appliance-rule-form"
        onSubmit={formMethods.handleSubmit(handleFormSubmit)}
      >
        <Stack hasGutter>
          <StackItem>
            <TextAreaFormGroup
              label="Rule definition"
              id="rule-json"
              name="ruleDefinition"
              isRequired
              labelHelp={
                <Button
                  type="button"
                  variant="link"
                  isInline
                  icon={<HelpIcon />}
                  aria-expanded={isHelpOpen}
                  aria-controls="rule-json-help"
                  onClick={onHelpToggle}
                >
                  JSON help
                </Button>
              }
              helpText="Enter or paste the rule as JSON. Review and edit the definition before creating the rule."
              textAreaProps={{
                rows: 22,
                spellCheck: false,
                resizeOrientation: "vertical",
                "aria-label": "Editable rule JSON",
              }}
            />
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
                Create rule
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

CreateApplianceRuleJsonForm.displayName = "CreateApplianceRuleJsonForm";
