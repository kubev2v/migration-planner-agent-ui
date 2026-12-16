import { css } from "@emotion/css";
import {
  Alert,
  Button,
  Content,
  ContentVariants,
  MenuToggle,
  type MenuToggleElement,
  Pagination,
  SearchInput,
  Select,
  SelectList,
  SelectOption,
  Stack,
  StackItem,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from "@patternfly/react-core";
import { ArrowLeftIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type React from "react";
import { useMemo, useState } from "react";
import { AppEmptyState } from "../../../../common/components";
import type { UndetectedVm } from "./appliancesApi";
import { paginateItems } from "./applicationFilters";
import {
  formatUnmatchedVmRuleEvaluationSummary,
  UNMATCHED_VM_EVALUATION_FILTER_OPTIONS,
  type UnmatchedListEvaluationFilter,
  unmatchedVmMatchesEvaluationFilter,
} from "./ruleEvidenceDisplay";

const vmSearchInputStyle = css`
  min-width: 17.5rem;
`;

const evaluationFilterStyle = css`
  min-width: 15rem;
`;

interface UnmatchedAppliancesPanelProps {
  vms: UndetectedVm[];
  loading?: boolean;
  error?: string | null;
  agentApi?: unknown;
  onBack: () => void;
  onRetry?: () => void;
  onOpenRuleEvaluation: (vm: UndetectedVm) => void;
}

export const UnmatchedAppliancesPanel: React.FC<
  UnmatchedAppliancesPanelProps
> = ({
  vms,
  loading = false,
  error = null,
  agentApi,
  onBack,
  onRetry,
  onOpenRuleEvaluation,
}) => {
  const [search, setSearch] = useState("");
  const [evaluationFilter, setEvaluationFilter] =
    useState<UnmatchedListEvaluationFilter>("all");
  const [isEvaluationFilterOpen, setIsEvaluationFilterOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const evaluationFilterLabel =
    UNMATCHED_VM_EVALUATION_FILTER_OPTIONS.find(
      (option) => option.value === evaluationFilter,
    )?.label ?? "All rule evaluations";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vms.filter((vm) => {
      if (
        !unmatchedVmMatchesEvaluationFilter(vm.ruleEvaluation, evaluationFilter)
      ) {
        return false;
      }
      if (!q) {
        return true;
      }
      return vm.name.toLowerCase().includes(q);
    });
  }, [evaluationFilter, search, vms]);

  const paginated = useMemo(
    () => paginateItems(filtered, page, pageSize),
    [filtered, page, pageSize],
  );

  const canOpenEvaluation = Boolean(agentApi);

  return (
    <Stack hasGutter>
      <StackItem>
        <Button variant="link" onClick={onBack} icon={<ArrowLeftIcon />}>
          Back to detected appliances
        </Button>
      </StackItem>
      <StackItem>
        <Title headingLevel="h2" size="xl">
          VMs without rule matches
        </Title>
        <Content component={ContentVariants.p}>
          Virtual machines in scope with no match from an enabled detection
          rule.
        </Content>
      </StackItem>
      {error ? (
        <StackItem>
          <Alert
            variant="danger"
            title="Unable to load unmatched virtual machines"
            actionLinks={
              onRetry ? (
                <Button variant="link" onClick={onRetry} isInline>
                  Retry
                </Button>
              ) : undefined
            }
          >
            {error}
          </Alert>
        </StackItem>
      ) : null}
      <StackItem>
        <Toolbar>
          <ToolbarContent>
            <ToolbarItem>
              <SearchInput
                aria-label="Search VMs"
                placeholder="Search VMs"
                value={search}
                onChange={(_event, value) => {
                  setSearch(value);
                  setPage(1);
                }}
                onClear={() => {
                  setSearch("");
                  setPage(1);
                }}
                className={vmSearchInputStyle}
              />
            </ToolbarItem>
            <ToolbarItem>
              <Select
                className={evaluationFilterStyle}
                isOpen={isEvaluationFilterOpen}
                selected={evaluationFilter}
                aria-label="Filter by rule evaluation"
                onSelect={(_event, selection) => {
                  setEvaluationFilter(
                    selection as UnmatchedListEvaluationFilter,
                  );
                  setIsEvaluationFilterOpen(false);
                  setPage(1);
                }}
                onOpenChange={setIsEvaluationFilterOpen}
                toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                  <MenuToggle
                    ref={toggleRef}
                    aria-label="Filter by rule evaluation"
                    onClick={() => setIsEvaluationFilterOpen((open) => !open)}
                    isExpanded={isEvaluationFilterOpen}
                  >
                    {evaluationFilterLabel}
                  </MenuToggle>
                )}
              >
                <SelectList>
                  {UNMATCHED_VM_EVALUATION_FILTER_OPTIONS.map((option) => (
                    <SelectOption key={option.value} value={option.value}>
                      {option.label}
                    </SelectOption>
                  ))}
                </SelectList>
              </Select>
            </ToolbarItem>
            <ToolbarItem align={{ default: "alignEnd" }}>
              <Pagination
                itemCount={filtered.length}
                perPage={pageSize}
                page={page}
                onSetPage={(_event, newPage) => setPage(newPage)}
                onPerPageSelect={(_event, newPerPage) => {
                  setPage(1);
                  setPageSize(newPerPage);
                }}
                variant="top"
                isCompact
              />
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>
        <Table
          aria-label="VMs without appliance rule matches"
          variant="compact"
        >
          <Thead>
            <Tr>
              <Th>VM name</Th>
              <Th>Rule evaluation</Th>
            </Tr>
          </Thead>
          <Tbody>
            {loading ? (
              <Tr>
                <Td colSpan={2}>Loading unmatched virtual machines...</Td>
              </Tr>
            ) : paginated.length === 0 ? (
              <Tr>
                <Td colSpan={2}>
                  <AppEmptyState
                    titleText={
                      vms.length === 0
                        ? "No unmatched virtual machines"
                        : "No virtual machines match your filters"
                    }
                    body={
                      vms.length === 0
                        ? "Every virtual machine in scope matched at least one enabled rule."
                        : "Try a different search or rule evaluation filter."
                    }
                  />
                </Td>
              </Tr>
            ) : (
              paginated.map((vm) => {
                const summary = formatUnmatchedVmRuleEvaluationSummary(
                  vm.ruleEvaluation,
                );
                return (
                  <Tr key={vm.id}>
                    <Td dataLabel="VM name">{vm.name}</Td>
                    <Td dataLabel="Rule evaluation">
                      {canOpenEvaluation ? (
                        <Button
                          variant="link"
                          isInline
                          className="pf-v6-u-p-0"
                          onClick={() => onOpenRuleEvaluation(vm)}
                        >
                          {summary}
                        </Button>
                      ) : (
                        summary
                      )}
                    </Td>
                  </Tr>
                );
              })
            )}
          </Tbody>
        </Table>
      </StackItem>
    </Stack>
  );
};

UnmatchedAppliancesPanel.displayName = "UnmatchedAppliancesPanel";
