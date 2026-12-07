import { css } from "@emotion/css";
import {
  Alert,
  Content,
  ContentVariants,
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
import { cloneRuleRequest } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleClone";
import { resolveReturnTo } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleRoutes";
import type { ApplianceRuleRequest } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRulesApi";
import { CreateApplianceRuleForm } from "./CreateApplianceRuleForm";

const createApplianceRuleFormStyle = css`
  max-width: 75rem;
`;

const defaultRuleRequest = (): ApplianceRuleRequest => ({
  name: "",
  category: "",
  vendor: "",
  conditions: [{ name: "vapp_product", expression: "" }],
  min_matched: 1,
  max_confidence: "high",
  osv_verdict: "unknown",
});

export const CreateApplianceRulePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = resolveReturnTo(searchParams);
  const [initialRequest, setInitialRequest] =
    useState<ApplianceRuleRequest>(defaultRuleRequest);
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
    setInitialRequest(
      cloneRuleRequest(
        source,
        rulesList.map((rule) => rule.name),
      ),
    );
  }, [cloneRuleId, rulesList]);

  const handleCancel = () => navigate(returnTo);

  const handleCreate = async (request: ApplianceRuleRequest) => {
    setError(null);
    try {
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
          <ApplianceRuleBreadcrumbs current="Create rule" />
        </StackItem>
        <StackItem>
          <Content component={ContentVariants.h2}>Create rule</Content>
        </StackItem>
        {error ? (
          <StackItem>
            <Alert variant="danger" title="Unable to create rule" isInline>
              {error}
            </Alert>
          </StackItem>
        ) : null}
        <StackItem>
          <div className={createApplianceRuleFormStyle}>
            <CreateApplianceRuleForm
              initialRequest={initialRequest}
              isLoading={isLoading}
              onCancel={handleCancel}
              onSubmit={handleCreate}
            />
          </div>
        </StackItem>
      </Stack>
    </PageSection>
  );
};

CreateApplianceRulePage.displayName = "CreateApplianceRulePage";
