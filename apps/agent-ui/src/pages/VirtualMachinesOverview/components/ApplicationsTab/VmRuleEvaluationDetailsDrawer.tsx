import { css } from "@emotion/css";
import {
  Button,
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
import type { VmRuleEvidenceRule } from "./appliancesApi";
import {
  getRuleEvaluationFilterLabel,
  getRuleEvidenceResultLabelColor,
  getVmRuleEvidenceResultLabel,
  getVmRuleEvidenceRuleKindLabel,
  RULE_EVALUATION_FILTER_OPTIONS,
  type RuleEvaluationFilter,
} from "./ruleEvidenceDisplay";
import { VmRuleEvidenceRuleExpandPanel } from "./VmRuleEvidenceRuleExpandPanel";

const drawerPanelStyle = css`
  min-width: 720px;
  max-width: min(56rem, 90vw);
  position: sticky;
  top: 0;
  align-self: flex-start;
  max-height: 100vh;
  overflow-y: auto;
`;

const toolbarStyle = css`
  display: flex;
  flex-wrap: wrap;
  gap: var(--pf-t--global--spacer--md);
  margin-bottom: var(--pf-t--global--spacer--md);
`;

const searchStyle = css`
  flex: 1 1 14rem;
  min-width: 14rem;
`;

const filterSelectStyle = css`
  flex: 0 1 12rem;
  min-width: 12rem;
`;

const RULE_TABLE_COLUMN_COUNT = 3;

export interface VmRuleEvaluationDrawerContext {
  vmId: string;
  vmName: string;
}

interface VmRuleEvaluationDetailsDrawerProps {
  context: VmRuleEvaluationDrawerContext;
  agentApi?: unknown;
  onClose: () => void;
}

function compareRules(a: VmRuleEvidenceRule, b: VmRuleEvidenceRule): number {
  return a.name.localeCompare(b.name);
}

export const VmRuleEvaluationDetailsDrawer: React.FC<
  VmRuleEvaluationDetailsDrawerProps
> = ({ context, agentApi, onClose }) => {
  const { data, isFetching, error } = useGetVmRuleEvidencesQuery(context.vmId, {
    skip: !agentApi,
  });
  const [ruleSearch, setRuleSearch] = useState("");
  const [resultFilter, setResultFilter] = useState<RuleEvaluationFilter>("all");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [expandedRuleIds, setExpandedRuleIds] = useState<Set<string>>(
    () => new Set(),
  );

  const displayRules = useMemo(() => {
    const rules = [...(data?.rules ?? [])].sort(compareRules);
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

  const hasAnyRules = (data?.rules?.length ?? 0) > 0;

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
            <Title headingLevel="h3" size="md">
              {context.vmName}
            </Title>
          </StackItem>

          <StackItem>
            <div className={toolbarStyle}>
              <SearchInput
                placeholder="Search rules"
                aria-label="Search rules"
                value={ruleSearch}
                onChange={(_event, value) => setRuleSearch(value)}
                onClear={() => setRuleSearch("")}
                className={searchStyle}
              />
              <Select
                className={filterSelectStyle}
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
                  {RULE_EVALUATION_FILTER_OPTIONS.map((option) => (
                    <SelectOption key={option.value} value={option.value}>
                      {option.label}
                    </SelectOption>
                  ))}
                </SelectList>
              </Select>
            </div>
          </StackItem>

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
                titleText="No rules to show"
                body="No rule evaluation results are available for this virtual machine."
                wrapInBullseye={false}
              />
            </StackItem>
          ) : displayRules.length === 0 ? (
            <StackItem>
              <AppEmptyState
                titleText="No rules match the current filters"
                body="Try adjusting your search or rule result filter."
                wrapInBullseye={false}
              />
            </StackItem>
          ) : (
            <StackItem>
              <Table aria-label="Rule evaluation results" variant="compact">
                <Thead>
                  <Tr>
                    <Th screenReaderText="Expand row" />
                    <Th>Rule name</Th>
                    <Th modifier="fitContent">Result</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {displayRules.map((rule) => {
                    const isExpanded = expandedRuleIds.has(rule.ruleId);
                    const ExpandIcon = isExpanded
                      ? AngleDownIcon
                      : AngleRightIcon;
                    const panelId = `vm-rule-evaluation-${rule.ruleId}`;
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
                                  <VmRuleEvidenceRuleExpandPanel rule={rule} />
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

VmRuleEvaluationDetailsDrawer.displayName = "VmRuleEvaluationDetailsDrawer";
