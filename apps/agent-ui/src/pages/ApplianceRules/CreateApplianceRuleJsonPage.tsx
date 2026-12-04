import {
  Alert,
  Button,
  Drawer,
  DrawerContent,
  DrawerContentBody,
  DrawerPanelContent,
  Flex,
  FlexItem,
  FormGroup,
  FormHelperText,
  PageSection,
  Stack,
  StackItem,
  TextArea,
} from "@patternfly/react-core";
import { HelpIcon } from "@patternfly/react-icons";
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

export const CreateApplianceRuleJsonPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = resolveReturnTo(searchParams);
  const [jsonText, setJsonText] = useState(DEFAULT_CREATE_RULE_JSON);
  const [parseError, setParseError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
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
    setJsonText(ruleToEditableJson(cloned));
  }, [cloneRuleId, rulesList]);

  const handleCancel = () => navigate(returnTo);

  const handleCreate = async () => {
    setParseError(null);
    setSaveError(null);
    try {
      const request = parseRuleRequestJson(jsonText);
      await saveRule({ request }).unwrap();
      navigate(returnTo);
    } catch (err) {
      if (err instanceof SyntaxError) {
        setParseError("Rule definition must be valid JSON.");
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : getSdkErrorMessage(err, "Failed to create appliance rule.");
      if (
        message.includes("required") ||
        message.includes("JSON") ||
        message.includes("condition")
      ) {
        setParseError(message);
      } else {
        setSaveError(
          getSdkErrorMessage(err, "Failed to create appliance rule."),
        );
      }
    }
  };

  const panelContent = isHelpOpen ? (
    <DrawerPanelContent isResizable defaultSize="380px" maxSize="50%">
      <ApplianceRuleJsonHelpPanel onClose={() => setIsHelpOpen(false)} />
    </DrawerPanelContent>
  ) : null;

  return (
    <Drawer isExpanded={isHelpOpen} position="end" isInline>
      <DrawerContent panelContent={panelContent}>
        <DrawerContentBody>
          <PageSection variant="default">
            <Stack hasGutter>
              <StackItem>
                <ApplianceRuleBreadcrumbs
                  current="Create rule from JSON"
                  pageTitle="Create rule from JSON"
                />
              </StackItem>
              {parseError || saveError ? (
                <StackItem>
                  <Alert
                    variant="danger"
                    title="Unable to create rule"
                    isInline
                  >
                    {parseError ?? saveError}
                  </Alert>
                </StackItem>
              ) : null}
              <StackItem>
                <Flex
                  alignItems={{ default: "alignItemsCenter" }}
                  spaceItems={{ default: "spaceItemsSm" }}
                  style={{ marginBottom: "8px" }}
                >
                  <FlexItem>
                    <strong>Rule definition *</strong>
                  </FlexItem>
                  <FlexItem>
                    <Button
                      variant="link"
                      isInline
                      icon={<HelpIcon />}
                      onClick={() => setIsHelpOpen(true)}
                    >
                      JSON help
                    </Button>
                  </FlexItem>
                </Flex>
                <FormGroup fieldId="rule-json">
                  <FormHelperText>
                    Enter or paste the rule as JSON. Review and edit the
                    definition before creating the rule.
                  </FormHelperText>
                  <TextArea
                    id="rule-json"
                    value={jsonText}
                    onChange={(_event, value) => setJsonText(value)}
                    resizeOrientation="vertical"
                    style={{ minHeight: "320px", fontFamily: "monospace" }}
                  />
                </FormGroup>
              </StackItem>
              <StackItem>
                <Button
                  variant="primary"
                  isLoading={isLoading}
                  onClick={() => void handleCreate()}
                >
                  Create rule
                </Button>{" "}
                <Button
                  variant="link"
                  onClick={handleCancel}
                  isDisabled={isLoading}
                >
                  Cancel
                </Button>
              </StackItem>
            </Stack>
          </PageSection>
        </DrawerContentBody>
      </DrawerContent>
    </Drawer>
  );
};

CreateApplianceRuleJsonPage.displayName = "CreateApplianceRuleJsonPage";
