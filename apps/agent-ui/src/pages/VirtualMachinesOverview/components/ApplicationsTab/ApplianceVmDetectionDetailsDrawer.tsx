import { css } from "@emotion/css";
import {
  Button,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  DrawerActions,
  DrawerCloseButton,
  DrawerHead,
  DrawerPanelBody,
  DrawerPanelContent,
  Label,
  MenuToggle,
  type MenuToggleElement,
  SearchInput,
  Select,
  SelectList,
  SelectOption,
  Spinner,
  Stack,
  StackItem,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from "@patternfly/react-core";
import { AngleDownIcon, AngleRightIcon } from "@patternfly/react-icons";
import {
  ExpandableRowContent,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from "@patternfly/react-table";
import type React from "react";
import { Fragment, useMemo, useState } from "react";
import { AppEmptyState } from "../../../../common/components";
import { useGetVmRuleEvidencesQuery } from "../../../../store/api/vmsEndpoints";
import { getSdkErrorMessage } from "../../../../store/baseQuery";
import { ApplianceConfidenceHelpPopover } from "./ApplianceConfidenceHelpPopover";
import { CONFIDENCE_HELP_TOOLTIP } from "./applianceConfidence";
import type { RuleEvidenceResult, VmRuleEvidenceRule } from "./appliancesApi";
import { getApplianceConfidenceDisplay } from "./applicationDisplay";
import { detectionTableConfidenceHeaderStyle } from "./detectionResultsTableStyles";
import {
  formatVmRuleEvidenceConditionsMatched,
  getRuleEvaluationFilterLabel,
  getRuleEvidenceResultLabelColor,
  getVmRuleEvidenceResultLabel,
  getVmRuleEvidenceRuleKindLabel,
  type RuleEvaluationFilter,
  VM_DETECTION_DETAILS_FILTER_OPTIONS,
} from "./ruleEvidenceDisplay";
import { VmRuleEvidenceRuleExpandPanel } from "./VmRuleEvidenceRuleExpandPanel";

const drawerPanelStyle = css`
  min-width: 50rem;
`;

const RULE_TABLE_COLUMN_COUNT = 5;

export interface ApplianceVmDetectionDrawerContext {
  vmId: string;
  vmName: string;
  applianceName: string;
  confidenceDisplay: string;
}

interface ApplianceVmDetectionDetailsDrawerProps {
  context: ApplianceVmDetectionDrawerContext;
  agentApi?: unknown;
  onClose: () => void;
}

function compareRulesForDisplay(
  a: VmRuleEvidenceRule,
  b: VmRuleEvidenceRule,
): number {
  const resultRank = (result: RuleEvidenceResult): number => {
    switch (result) {
      case "matched":
        return 0;
      case "did_not_match":
        return 1;
      case "data_unavailable":
        return 2;
      default:
        return 3;
    }
  };
  const byResult = resultRank(a.result) - resultRank(b.result);
  if (byResult !== 0) {
    return byResult;
  }
  return a.name.localeCompare(b.name);
}

export const ApplianceVmDetectionDetailsDrawer: React.FC<
  ApplianceVmDetectionDetailsDrawerProps
> = ({ context, agentApi, onClose }) => {
  const { data, isFetching, error } = useGetVmRuleEvidencesQuery(context.vmId, {
    skip: !agentApi,
  });
  const [expandedRuleIds, setExpandedRuleIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [ruleSearch, setRuleSearch] = useState("");
  const [resultFilter, setResultFilter] =
    useState<RuleEvaluationFilter>("matched");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const tableRules = useMemo(() => {
    const rules = [...(data?.rules ?? [])].sort(compareRulesForDisplay);
    const search = ruleSearch.trim().toLowerCase();
    return rules.filter((rule) => {
      if (resultFilter !== "all" && rule.result !== resultFilter) {
        return false;
      }
      if (!search) {
        return true;
      }
      return rule.name.toLowerCase().includes(search);
    });
  }, [data?.rules, resultFilter, ruleSearch]);

  const filterLabel = getRuleEvaluationFilterLabel(resultFilter);
  const hasAnyRules = (data?.rules?.length ?? 0) > 0;

  const loadError = error
    ? getSdkErrorMessage(error, "Failed to load detection details.")
    : null;

  const toggleRuleExpanded = (ruleId: string) => {
    setExpandedRuleIds((current) => {
      const next = new Set(current);
      if (next.has(ruleId)) {
        next.delete(ruleId);
      } else {
        next.add(ruleId);
      }
      return next;
    });
  };

  return (
    <DrawerPanelContent className={drawerPanelStyle}>
      <DrawerHead>
        <Title headingLevel="h2" size="lg">
          Detection details
        </Title>
        <DrawerActions>
          <DrawerCloseButton onClick={onClose} />
        </DrawerActions>
      </DrawerHead>
      <DrawerPanelBody>
        <Stack hasGutter>
          <StackItem>
            <DescriptionList isCompact>
              <DescriptionListGroup>
                <DescriptionListTerm>VM name</DescriptionListTerm>
                <DescriptionListDescription>
                  {context.vmName}
                </DescriptionListDescription>
              </DescriptionListGroup>
              <DescriptionListGroup>
                <DescriptionListTerm>Appliance name</DescriptionListTerm>
                <DescriptionListDescription>
                  {context.applianceName}
                </DescriptionListDescription>
              </DescriptionListGroup>
              <DescriptionListGroup>
                <DescriptionListTerm>VM confidence</DescriptionListTerm>
                <DescriptionListDescription>
                  <span className={detectionTableConfidenceHeaderStyle}>
                    {context.confidenceDisplay}
                    <ApplianceConfidenceHelpPopover inline />
                  </span>
                </DescriptionListDescription>
              </DescriptionListGroup>
            </DescriptionList>
          </StackItem>

          {agentApi ? (
            <StackItem>
              <Toolbar>
                <ToolbarContent>
                  <ToolbarItem>
                    <SearchInput
                      placeholder="Search rules"
                      aria-label="Search rules"
                      value={ruleSearch}
                      onChange={(_event, value) => setRuleSearch(value)}
                      onClear={() => setRuleSearch("")}
                    />
                  </ToolbarItem>
                  <ToolbarItem>
                    <Select
                      isOpen={isFilterOpen}
                      selected={resultFilter}
                      aria-label="Filter rule results"
                      onSelect={(_event, selection) => {
                        setResultFilter(selection as RuleEvaluationFilter);
                        setIsFilterOpen(false);
                      }}
                      onOpenChange={setIsFilterOpen}
                      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                        <MenuToggle
                          ref={toggleRef}
                          aria-label="Filter rule results"
                          onClick={() => setIsFilterOpen((open) => !open)}
                          isExpanded={isFilterOpen}
                          isFullWidth
                        >
                          {filterLabel}
                        </MenuToggle>
                      )}
                    >
                      <SelectList>
                        {VM_DETECTION_DETAILS_FILTER_OPTIONS.map((option) => (
                          <SelectOption key={option.value} value={option.value}>
                            {option.label}
                          </SelectOption>
                        ))}
                      </SelectList>
                    </Select>
                  </ToolbarItem>
                </ToolbarContent>
              </Toolbar>
            </StackItem>
          ) : null}

          {!agentApi ? (
            <StackItem>
              <AppEmptyState
                titleText="Detection details unavailable"
                body="Connect to the agent to load rule-level evidence."
                wrapInBullseye={false}
              />
            </StackItem>
          ) : isFetching && !data ? (
            <StackItem>
              <Spinner size="md" aria-label="Loading detection details" />
            </StackItem>
          ) : loadError ? (
            <StackItem>
              <AppEmptyState
                titleText="Unable to load detection details"
                body={loadError}
                status="danger"
                wrapInBullseye={false}
              />
            </StackItem>
          ) : !hasAnyRules ? (
            <StackItem>
              <AppEmptyState
                titleText="No matching rules"
                body="No enabled rules matched this virtual machine in the latest detection."
                wrapInBullseye={false}
              />
            </StackItem>
          ) : tableRules.length === 0 ? (
            <StackItem>
              <AppEmptyState
                titleText="No rules match the current filters"
                body="Try adjusting your search or rule result filter."
                wrapInBullseye={false}
              />
            </StackItem>
          ) : (
            <StackItem>
              <Table aria-label="Matching rules" variant="compact">
                <Thead>
                  <Tr>
                    <Th screenReaderText="Expand row" />
                    <Th>Rule name</Th>
                    <Th
                      info={{
                        popover: CONFIDENCE_HELP_TOOLTIP,
                      }}
                    >
                      Confidence
                    </Th>
                    <Th>Conditions matched</Th>
                    <Th modifier="fitContent">Result</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {tableRules.map((rule) => {
                    const isExpanded = expandedRuleIds.has(rule.ruleId);
                    const ExpandIcon = isExpanded
                      ? AngleDownIcon
                      : AngleRightIcon;
                    const panelId = `vm-rule-evidence-${rule.ruleId}`;
                    return (
                      <Fragment key={rule.ruleId}>
                        <Tr>
                          <Td dataLabel="Expand">
                            <Button
                              variant="plain"
                              aria-label={
                                isExpanded
                                  ? `Collapse ${rule.name}`
                                  : `Expand ${rule.name}`
                              }
                              aria-expanded={isExpanded}
                              aria-controls={panelId}
                              onClick={() => toggleRuleExpanded(rule.ruleId)}
                              className="pf-v6-u-p-0"
                            >
                              <ExpandIcon />
                            </Button>
                          </Td>
                          <Td dataLabel="Rule name">
                            <div>{rule.name}</div>
                            <Label
                              isCompact
                              color={rule.kind === "custom" ? "blue" : "grey"}
                              className="pf-v6-u-mt-xs"
                            >
                              {getVmRuleEvidenceRuleKindLabel(rule.kind)}
                            </Label>
                          </Td>
                          <Td dataLabel="Confidence">
                            {rule.confidence !== undefined
                              ? getApplianceConfidenceDisplay({
                                  confidence: rule.confidence,
                                })
                              : "—"}
                          </Td>
                          <Td dataLabel="Conditions matched">
                            {formatVmRuleEvidenceConditionsMatched(rule)}
                          </Td>
                          <Td dataLabel="Result" modifier="fitContent">
                            <Label
                              isCompact
                              color={getRuleEvidenceResultLabelColor(
                                rule.result,
                              )}
                            >
                              {getVmRuleEvidenceResultLabel(rule.result)}
                            </Label>
                          </Td>
                        </Tr>
                        {isExpanded ? (
                          <Tr>
                            <Td colSpan={RULE_TABLE_COLUMN_COUNT} noPadding>
                              <ExpandableRowContent>
                                <div id={panelId}>
                                  <VmRuleEvidenceRuleExpandPanel
                                    rule={rule}
                                    showApplianceRuleHeader
                                    onCollapse={() =>
                                      toggleRuleExpanded(rule.ruleId)
                                    }
                                  />
                                </div>
                              </ExpandableRowContent>
                            </Td>
                          </Tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </Tbody>
              </Table>
            </StackItem>
          )}
        </Stack>
      </DrawerPanelBody>
    </DrawerPanelContent>
  );
};

ApplianceVmDetectionDetailsDrawer.displayName =
  "ApplianceVmDetectionDetailsDrawer";
