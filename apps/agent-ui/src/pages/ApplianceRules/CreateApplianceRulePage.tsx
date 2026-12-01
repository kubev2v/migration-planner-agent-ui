import {
  Alert,
  Button,
  PageSection,
  Stack,
  StackItem,
} from "@patternfly/react-core";
import type React from "react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  useGetApplianceRulesQuery,
  useSaveApplianceRuleMutation,
} from "../../store/api/applianceRulesEndpoints";
import { getSdkErrorMessage } from "../../store/baseQuery";
import { ApplianceRuleBreadcrumbs } from "../VirtualMachinesOverview/components/ApplicationsTab/ApplianceRuleBreadcrumbs";
import { ApplianceRuleFormFields } from "../VirtualMachinesOverview/components/ApplicationsTab/ApplianceRuleFormFields";
import { cloneRuleRequest } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleClone";
import {
  buildRuleRequestFromForm,
  type CreateRuleFormState,
  newRuleConditionFormState,
  ruleRequestToFormState,
} from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleRequestBuilder";
import { resolveReturnTo } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleRoutes";

const defaultFormState = (): CreateRuleFormState => ({
  applianceName: "",
  category: "",
  vendor: "",
  conditions: [newRuleConditionFormState()],
  minMatched: 1,
  maxConfidence: "high",
  osvVerdict: "unknown",
});

export const CreateApplianceRulePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = resolveReturnTo(searchParams);
  const [form, setForm] = useState<CreateRuleFormState>(defaultFormState);
  const [error, setError] = useState<string | null>(null);
  const [saveRule, { isLoading }] = useSaveApplianceRuleMutation();
  const cloneRuleId = searchParams.get("cloneRuleId");
  const { data: rulesList = [] } = useGetApplianceRulesQuery();

  useEffect(() => {
    if (!cloneRuleId || rulesList.length === 0) {
      return;
    }
    const source = rulesList.find(
      (rule) => rule.id === cloneRuleId || rule.name === cloneRuleId,
    );
    if (!source) {
      return;
    }
    const cloned = cloneRuleRequest(
      source,
      rulesList.map((rule) => rule.name),
    );
    setForm(ruleRequestToFormState(cloned));
  }, [cloneRuleId, rulesList]);

  const handleCancel = () => navigate(returnTo);

  const handleCreate = async () => {
    setError(null);
    try {
      const request = buildRuleRequestFromForm(form);
      await saveRule({ request }).unwrap();
      navigate(returnTo);
    } catch (err) {
      setError(getSdkErrorMessage(err, "Failed to create appliance rule."));
    }
  };

  return (
    <PageSection variant="default">
      <Stack hasGutter>
        <StackItem>
          <ApplianceRuleBreadcrumbs
            current="Create rule"
            pageTitle="Create rule"
          />
        </StackItem>
        {error ? (
          <StackItem>
            <Alert variant="danger" title="Unable to create rule" isInline>
              {error}
            </Alert>
          </StackItem>
        ) : null}
        <StackItem>
          <ApplianceRuleFormFields form={form} onChange={setForm} />
        </StackItem>
        <StackItem>
          <Button
            variant="primary"
            isLoading={isLoading}
            onClick={() => void handleCreate()}
          >
            Create rule
          </Button>{" "}
          <Button variant="link" onClick={handleCancel} isDisabled={isLoading}>
            Cancel
          </Button>
        </StackItem>
      </Stack>
    </PageSection>
  );
};

CreateApplianceRulePage.displayName = "CreateApplianceRulePage";
