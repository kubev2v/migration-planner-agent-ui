import {
  Alert,
  Content,
  ContentVariants,
  Drawer,
  DrawerContent,
  DrawerContentBody,
  DrawerPanelContent,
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
import { ApplianceRuleJsonHelpPanel } from "../VirtualMachinesOverview/components/ApplicationsTab/ApplianceRuleJsonHelpDrawer";
import { cloneRuleRequest } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleClone";
import {
  DEFAULT_CREATE_RULE_JSON,
  parseRuleRequestJson,
  ruleToEditableJson,
} from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleRequestBuilder";
import { resolveReturnTo } from "../VirtualMachinesOverview/components/ApplicationsTab/applianceRuleRoutes";
import { CreateApplianceRuleJsonForm } from "./CreateApplianceRuleJsonForm";

export const CreateApplianceRuleJsonPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = resolveReturnTo(searchParams);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [initialJson, setInitialJson] = useState(DEFAULT_CREATE_RULE_JSON);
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
    setInitialJson(ruleToEditableJson(cloned));
  }, [cloneRuleId, rulesList]);

  const handleCancel = () => navigate(returnTo);

  const handleCreate = async (ruleDefinition: string) => {
    setSaveError(null);
    try {
      const request = parseRuleRequestJson(ruleDefinition);
      await saveRule({ request }).unwrap();
      navigate(returnTo);
    } catch (err) {
      setSaveError(getSdkErrorMessage(err, "Failed to create appliance rule."));
    }
  };

  const panelContent = (
    <DrawerPanelContent
      id="rule-json-help"
      isResizable
      defaultSize="380px"
      maxSize="50%"
    >
      <ApplianceRuleJsonHelpPanel onClose={() => setIsHelpOpen(false)} />
    </DrawerPanelContent>
  );

  return (
    <Drawer isExpanded={isHelpOpen} position="end" isInline>
      <DrawerContent panelContent={panelContent}>
        <DrawerContentBody>
          <PageSection variant="default">
            <Stack hasGutter>
              <StackItem>
                <ApplianceRuleBreadcrumbs current="Create rule from JSON" />
              </StackItem>
              <StackItem>
                <Content component={ContentVariants.h2}>
                  Create rule from JSON
                </Content>
              </StackItem>
              {saveError ? (
                <StackItem>
                  <Alert
                    variant="danger"
                    title="Unable to create rule"
                    isInline
                  >
                    {saveError}
                  </Alert>
                </StackItem>
              ) : null}
              <StackItem>
                <CreateApplianceRuleJsonForm
                  initialJson={initialJson}
                  isHelpOpen={isHelpOpen}
                  isLoading={isLoading}
                  onCancel={handleCancel}
                  onHelpToggle={() => setIsHelpOpen((open) => !open)}
                  onSubmit={handleCreate}
                />
              </StackItem>
            </Stack>
          </PageSection>
        </DrawerContentBody>
      </DrawerContent>
    </Drawer>
  );
};

CreateApplianceRuleJsonPage.displayName = "CreateApplianceRuleJsonPage";
