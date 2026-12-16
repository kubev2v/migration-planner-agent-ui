import {
  Alert,
  AlertActionCloseButton,
  Button,
  Card,
  CardBody,
  CardTitle,
  Checkbox,
  Drawer,
  DrawerContent,
  DrawerContentBody,
  Dropdown,
  DropdownItem,
  DropdownList,
  Grid,
  GridItem,
  Label,
  MenuToggle,
  type MenuToggleElement,
  Pagination,
  Spinner,
  Stack,
  StackItem,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from "@patternfly/react-core";
import { CloudServerIcon, SearchIcon } from "@patternfly/react-icons";
import {
  ExpandableRowContent,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from "@patternfly/react-table";
import {
  type FC,
  Fragment,
  type Ref,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { DefaultApiInterface } from "../../../../api/agentApi";
import { AppEmptyState } from "../../../../common/components";
import {
  AttributeValueFilter,
  type AttributeValueFilterAttribute,
  attributeValueFilterToolbarStyle,
} from "../../../../common/components/attribute-value-filter";
import {
  useGetVMLabelsQuery,
  useUpdateVMLabelsMutation,
} from "../../../../store/api/vmsEndpoints";
import { AddLabelsModal } from "../../../Groups/components/modals/AddLabelsModal";
import { AddToGroupModal } from "../../../Groups/components/modals/AddToGroupModal";
import { CreateGroupFromSelectionModal } from "../../../Groups/components/modals/CreateGroupFromSelectionModal";
import { ApplianceDetectedVmsExpandPanel } from "./ApplianceDetectedVmsExpandPanel";
import {
  ApplianceVmDetectionDetailsDrawer,
  type ApplianceVmDetectionDrawerContext,
} from "./ApplianceVmDetectionDetailsDrawer";
import { CONFIDENCE_HELP_TOOLTIP } from "./applianceConfidence";
import {
  filterAppliances,
  getUniqueApplianceCategories,
  getUniqueApplianceVendors,
} from "./applianceFilters";
import {
  getOsvVerdictLabel,
  getOsvVerdictLabelColor,
} from "./applianceRuleDisplay";
import type {
  ApplianceRule,
  ApplianceRuleOsvVerdict,
} from "./applianceRulesApi";
import {
  type ApplianceOverview,
  getApplianceRowKey,
  migrationReadinessToOsvVerdict,
  type UndetectedVm,
} from "./appliancesApi";
import {
  getApplianceConfidenceDisplay,
  getApplicationVendorDisplay,
} from "./applicationDisplay";
import { paginateItems } from "./applicationFilters";
import { detectionRulesExpandableTableStyle } from "./detectionResultsTableStyles";
import { UnmatchedAppliancesPanel } from "./UnmatchedAppliancesPanel";
import {
  VmRuleEvaluationDetailsDrawer,
  type VmRuleEvaluationDrawerContext,
} from "./VmRuleEvaluationDetailsDrawer";

interface DetectedAppliancesTabProps {
  appliances: ApplianceOverview[];
  rules: ApplianceRule[];
  loading?: boolean;
  error?: string | null;
  unmatchedVmCount?: number;
  unmatchedVms?: UndetectedVm[];
  unmatchedLoading?: boolean;
  unmatchedError?: string | null;
  onRetryUnmatched?: () => void;
  agentApi?: DefaultApiInterface;
  vmScopeExpression?: string;
  selectedApplianceName?: string | null;
  onClearSelectedAppliance?: () => void;
  onNavigateToVm?: (vmId: string) => void;
}

function countPotentialApplianceVms(appliances: ApplianceOverview[]): number {
  const ids = new Set<string>();
  for (const appliance of appliances) {
    for (const vm of appliance.vms) {
      ids.add(vm.id);
    }
  }
  return ids.size;
}

export const DetectedAppliancesTab: FC<DetectedAppliancesTabProps> = ({
  appliances,
  rules,
  loading = false,
  error = null,
  unmatchedVmCount = 0,
  unmatchedVms = [],
  unmatchedLoading = false,
  unmatchedError = null,
  onRetryUnmatched,
  agentApi,
  vmScopeExpression,
  selectedApplianceName = null,
  onClearSelectedAppliance,
  onNavigateToVm,
}) => {
  const [resultsView, setResultsView] = useState<"detected" | "unmatched">(
    "detected",
  );
  const [nameSearch, setNameSearch] = useState("");
  const [vmNameSearch, setVmNameSearch] = useState("");
  const [selectedVendors, setSelectedVendors] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedReadiness, setSelectedReadiness] = useState<
    ApplianceRuleOsvVerdict[]
  >([]);
  const [selectedConfidencePercents, setSelectedConfidencePercents] = useState<
    number[]
  >([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedApplianceNames, setSelectedApplianceNames] = useState<
    Set<string>
  >(() => new Set());
  const [isBulkSelectOpen, setIsBulkSelectOpen] = useState(false);
  const [isBulkActionsOpen, setIsBulkActionsOpen] = useState(false);
  const [expandedApplianceNames, setExpandedApplianceNames] = useState<
    Set<string>
  >(() => new Set());
  const [selectedVmIds, setSelectedVmIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [detectionDrawerContext, setDetectionDrawerContext] =
    useState<ApplianceVmDetectionDrawerContext | null>(null);
  const [unmatchedVmDrawerContext, setUnmatchedVmDrawerContext] =
    useState<VmRuleEvaluationDrawerContext | null>(null);
  const [isAddLabelsModalOpen, setIsAddLabelsModalOpen] = useState(false);
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [isAddToGroupModalOpen, setIsAddToGroupModalOpen] = useState(false);
  const [actionVmIds, setActionVmIds] = useState<string[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);
  const { data: availableLabels = [] } = useGetVMLabelsQuery(undefined, {
    skip: !agentApi,
  });
  const [updateVMLabels] = useUpdateVMLabelsMutation();

  const ruleByApplianceName = useMemo(() => {
    const map = new Map<string, ApplianceRule>();
    for (const rule of rules) {
      map.set(rule.name, rule);
    }
    return map;
  }, [rules]);

  const vendorOptions = useMemo(
    () => getUniqueApplianceVendors(appliances),
    [appliances],
  );
  const categoryOptions = useMemo(
    () => getUniqueApplianceCategories(rules),
    [rules],
  );

  const closeDetectionDrawer = useCallback(() => {
    setDetectionDrawerContext(null);
  }, []);

  const closeUnmatchedVmDrawer = useCallback(() => {
    setUnmatchedVmDrawerContext(null);
  }, []);

  const closeDrawer = useCallback(() => {
    closeDetectionDrawer();
    onClearSelectedAppliance?.();
  }, [closeDetectionDrawer, onClearSelectedAppliance]);

  const resetPage = useCallback(() => setPage(1), []);

  const clearApplianceSelection = useCallback(() => {
    setSelectedApplianceNames(new Set());
    setSelectedVmIds(new Set());
  }, []);

  const filterAttributes = useMemo((): AttributeValueFilterAttribute[] => {
    const readinessOptions: ApplianceRuleOsvVerdict[] = [
      "supported",
      "unknown",
      "conditional",
      "blocked",
    ];
    return [
      {
        id: "applianceName",
        label: "Appliance name",
        type: "text",
        placeholder: "Search by appliance name",
        value: nameSearch,
        onChange: (value: string) => {
          closeDrawer();
          setNameSearch(value);
          clearApplianceSelection();
          resetPage();
        },
      },
      {
        id: "vmName",
        label: "VM name",
        type: "text",
        placeholder: "Search by VM name",
        value: vmNameSearch,
        onChange: (value: string) => {
          closeDrawer();
          setVmNameSearch(value);
          clearApplianceSelection();
          resetPage();
        },
      },
      {
        id: "vendor",
        label: "Vendor",
        type: "searchable-checkbox",
        options: vendorOptions.map((vendor) => ({
          value: vendor,
          label: vendor,
        })),
        selections: selectedVendors,
        onSelectionsChange: (selections: string[]) => {
          closeDrawer();
          setSelectedVendors(selections);
          clearApplianceSelection();
          resetPage();
        },
      },
      {
        id: "category",
        label: "Category",
        type: "searchable-checkbox",
        options: categoryOptions.map((category) => ({
          value: category,
          label: category,
        })),
        selections: selectedCategories,
        onSelectionsChange: (selections: string[]) => {
          closeDrawer();
          setSelectedCategories(selections);
          clearApplianceSelection();
          resetPage();
        },
      },
      {
        id: "readiness",
        label: "Migration readiness",
        type: "checkbox",
        options: readinessOptions.map((verdict) => ({
          value: verdict,
          label: getOsvVerdictLabel(verdict),
        })),
        selections: selectedReadiness,
        onSelectionsChange: (selections: string[]) => {
          closeDrawer();
          setSelectedReadiness(selections as ApplianceRuleOsvVerdict[]);
          clearApplianceSelection();
          resetPage();
        },
      },
      {
        id: "confidence",
        label: "Confidence",
        type: "checkbox",
        options: [
          { value: "75", label: "High (75%)" },
          { value: "50", label: "Medium (50%)" },
          { value: "25", label: "Low (25%)" },
        ],
        selections: selectedConfidencePercents.map(String),
        onSelectionsChange: (selections: string[]) => {
          closeDrawer();
          setSelectedConfidencePercents(
            selections.map((s) => Number(s)).filter((n) => !Number.isNaN(n)),
          );
          clearApplianceSelection();
          resetPage();
        },
      },
    ];
  }, [
    categoryOptions,
    clearApplianceSelection,
    closeDrawer,
    nameSearch,
    resetPage,
    selectedCategories,
    selectedConfidencePercents,
    selectedReadiness,
    selectedVendors,
    vendorOptions,
    vmNameSearch,
  ]);

  const filteredAppliances = useMemo(
    () =>
      filterAppliances(
        appliances,
        {
          nameSearch,
          vmNameSearch,
          vmIds: [],
          vendors: selectedVendors,
          versions: [],
          categories: selectedCategories,
          readiness: selectedReadiness,
          confidencePercents: selectedConfidencePercents,
        },
        ruleByApplianceName,
      ),
    [
      appliances,
      nameSearch,
      vmNameSearch,
      selectedVendors,
      selectedCategories,
      selectedReadiness,
      selectedConfidencePercents,
      ruleByApplianceName,
    ],
  );

  const paginatedAppliances = useMemo(
    () => paginateItems(filteredAppliances, page, pageSize),
    [filteredAppliances, page, pageSize],
  );

  const pageApplianceKeys = useMemo(
    () => paginatedAppliances.map(getApplianceRowKey),
    [paginatedAppliances],
  );
  const allFilteredApplianceKeys = useMemo(
    () => filteredAppliances.map(getApplianceRowKey),
    [filteredAppliances],
  );
  const allPageAppliancesSelected =
    pageApplianceKeys.length > 0 &&
    pageApplianceKeys.every((key) => selectedApplianceNames.has(key));
  const somePageAppliancesSelected =
    pageApplianceKeys.some((key) => selectedApplianceNames.has(key)) &&
    !allPageAppliancesSelected;

  const selectedVmIdsForActions = useMemo(
    () => [...selectedVmIds],
    [selectedVmIds],
  );

  const selectApplianceNames = useCallback(
    (names: string[]) => {
      setSelectedApplianceNames(new Set(names));
      const vmIds = new Set<string>();
      for (const key of names) {
        const appliance = filteredAppliances.find(
          (entry) => getApplianceRowKey(entry) === key,
        );
        if (!appliance) {
          continue;
        }
        for (const vm of appliance.vms) {
          vmIds.add(vm.id);
        }
      }
      setSelectedVmIds(vmIds);
    },
    [filteredAppliances],
  );

  const toggleApplianceSelected = useCallback(
    (appliance: ApplianceOverview, isSelected: boolean) => {
      const rowKey = getApplianceRowKey(appliance);
      setSelectedApplianceNames((current) => {
        const next = new Set(current);
        if (isSelected) {
          next.add(rowKey);
        } else {
          next.delete(rowKey);
        }
        return next;
      });
      setSelectedVmIds((current) => {
        const next = new Set(current);
        for (const vm of appliance.vms) {
          if (isSelected) {
            next.add(vm.id);
          } else {
            next.delete(vm.id);
          }
        }
        return next;
      });
    },
    [],
  );

  const toggleVmSelected = useCallback(
    (vmId: string, appliance: ApplianceOverview, isSelected: boolean) => {
      setSelectedVmIds((current) => {
        const next = new Set(current);
        if (isSelected) {
          next.add(vmId);
        } else {
          next.delete(vmId);
        }
        const rowKey = getApplianceRowKey(appliance);
        const allSelected = appliance.vms.every((vm) => next.has(vm.id));
        setSelectedApplianceNames((names) => {
          const updated = new Set(names);
          if (allSelected) {
            updated.add(rowKey);
          } else {
            updated.delete(rowKey);
          }
          return updated;
        });
        return next;
      });
    },
    [],
  );

  const openMatchingRulesDrawer = useCallback(
    (context: ApplianceVmDetectionDrawerContext) => {
      setUnmatchedVmDrawerContext(null);
      setDetectionDrawerContext(context);
    },
    [],
  );

  const openUnmatchedVmRuleEvaluation = useCallback((vm: UndetectedVm) => {
    setDetectionDrawerContext(null);
    setUnmatchedVmDrawerContext({
      vmId: vm.id,
      vmName: vm.name,
    });
  }, []);

  const clearAllFilters = useCallback(() => {
    closeDrawer();
    setNameSearch("");
    setVmNameSearch("");
    setSelectedVendors([]);
    setSelectedCategories([]);
    setSelectedReadiness([]);
    setSelectedConfidencePercents([]);
    clearApplianceSelection();
    resetPage();
  }, [clearApplianceSelection, closeDrawer, resetPage]);

  const bulkSelectToggleLabel =
    selectedApplianceNames.size > 0
      ? `${selectedApplianceNames.size} selected`
      : "Select appliances";

  const openBulkAddLabels = useCallback(() => {
    setActionError(null);
    setActionVmIds(selectedVmIdsForActions);
    setIsAddLabelsModalOpen(true);
  }, [selectedVmIdsForActions]);

  const openBulkCreateGroup = useCallback(() => {
    setActionVmIds(selectedVmIdsForActions);
    setIsCreateGroupModalOpen(true);
  }, [selectedVmIdsForActions]);

  const openBulkAddToGroup = useCallback(() => {
    setActionVmIds(selectedVmIdsForActions);
    setIsAddToGroupModalOpen(true);
  }, [selectedVmIdsForActions]);

  const tableColumnCount = 8;

  const potentialApplianceVms = useMemo(
    () => countPotentialApplianceVms(appliances),
    [appliances],
  );

  const canOpenUnmatchedVmList = Boolean(agentApi);

  const openUnmatchedView = useCallback(() => {
    if (!agentApi) {
      return;
    }
    closeDetectionDrawer();
    closeUnmatchedVmDrawer();
    setResultsView("unmatched");
  }, [agentApi, closeDetectionDrawer, closeUnmatchedVmDrawer]);

  const toggleApplianceExpanded = useCallback((name: string) => {
    setExpandedApplianceNames((current) => {
      const next = new Set(current);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!selectedApplianceName || loading) {
      return;
    }
    const appliance = appliances.find(
      (entry) => entry.name === selectedApplianceName,
    );
    if (appliance) {
      setExpandedApplianceNames((current) => {
        const next = new Set(current);
        next.add(getApplianceRowKey(appliance));
        return next;
      });
    }
  }, [appliances, loading, selectedApplianceName]);

  useEffect(() => {
    if (!vmNameSearch.trim()) {
      return;
    }
    setExpandedApplianceNames(
      new Set(filteredAppliances.map(getApplianceRowKey)),
    );
  }, [vmNameSearch, filteredAppliances]);

  const handleSubmitLabels = useCallback(
    async (labelsToAdd: string[], _labelsToRemove: string[]) => {
      if (!agentApi || actionVmIds.length === 0 || labelsToAdd.length === 0) {
        return;
      }
      setActionError(null);
      const results = await Promise.allSettled(
        labelsToAdd.map((label) =>
          updateVMLabels({ label, add: actionVmIds }).unwrap(),
        ),
      );
      const failedCount = results.filter(
        (result) => result.status === "rejected",
      ).length;
      if (failedCount > 0) {
        const message = `Failed to apply ${failedCount} of ${labelsToAdd.length} label(s).`;
        setActionError(message);
        throw new Error(message);
      }
    },
    [actionVmIds, agentApi, updateVMLabels],
  );

  const panelContent = detectionDrawerContext ? (
    <ApplianceVmDetectionDetailsDrawer
      key={detectionDrawerContext.vmId}
      context={detectionDrawerContext}
      agentApi={agentApi}
      onClose={closeDetectionDrawer}
    />
  ) : unmatchedVmDrawerContext ? (
    <VmRuleEvaluationDetailsDrawer
      key={unmatchedVmDrawerContext.vmId}
      context={unmatchedVmDrawerContext}
      agentApi={agentApi}
      onClose={closeUnmatchedVmDrawer}
    />
  ) : null;

  const isDrawerExpanded =
    detectionDrawerContext !== null || unmatchedVmDrawerContext !== null;

  return (
    <>
      <Stack hasGutter>
        {unmatchedError && resultsView === "detected" ? (
          <StackItem>
            <Alert
              variant="danger"
              title="Unable to load unmatched virtual machines"
              actionLinks={
                onRetryUnmatched ? (
                  <Button variant="link" onClick={onRetryUnmatched} isInline>
                    Retry
                  </Button>
                ) : undefined
              }
            >
              {unmatchedError}
            </Alert>
          </StackItem>
        ) : null}
        <StackItem>
          <Grid hasGutter>
            <GridItem sm={12} md={6}>
              <Card isCompact isFullHeight>
                <CardTitle>Potential appliance VMs</CardTitle>
                <CardBody>
                  <Title headingLevel="h3" size="4xl">
                    {potentialApplianceVms}
                  </Title>
                </CardBody>
              </Card>
            </GridItem>
            <GridItem sm={12} md={6}>
              <Card isCompact isFullHeight>
                <CardTitle>VMs without rule matches</CardTitle>
                <CardBody>
                  {unmatchedLoading ? (
                    <Spinner
                      size="md"
                      aria-label="Loading unmatched VM count"
                    />
                  ) : unmatchedError ? (
                    <Title headingLevel="h3" size="4xl">
                      —
                    </Title>
                  ) : canOpenUnmatchedVmList && unmatchedVmCount > 0 ? (
                    <Button
                      variant="link"
                      isInline
                      onClick={openUnmatchedView}
                      className="pf-v6-u-p-0"
                    >
                      <Title headingLevel="h3" size="4xl">
                        {unmatchedVmCount}
                      </Title>
                    </Button>
                  ) : (
                    <Title headingLevel="h3" size="4xl">
                      {unmatchedVmCount}
                    </Title>
                  )}
                </CardBody>
              </Card>
            </GridItem>
          </Grid>
        </StackItem>

        <Drawer isExpanded={isDrawerExpanded} isInline position="end">
          <DrawerContent panelContent={panelContent}>
            <DrawerContentBody>
              {resultsView === "unmatched" ? (
                <StackItem>
                  <UnmatchedAppliancesPanel
                    vms={unmatchedVms}
                    loading={unmatchedLoading}
                    error={unmatchedError}
                    agentApi={agentApi}
                    onBack={() => {
                      closeUnmatchedVmDrawer();
                      setResultsView("detected");
                    }}
                    onRetry={agentApi ? onRetryUnmatched : undefined}
                    onOpenRuleEvaluation={openUnmatchedVmRuleEvaluation}
                  />
                </StackItem>
              ) : null}

              {error && resultsView === "detected" && (
                <StackItem>
                  <Alert variant="danger" title="Error loading appliances">
                    {error}
                  </Alert>
                </StackItem>
              )}
              {actionError && resultsView === "detected" && (
                <StackItem>
                  <Alert
                    variant="danger"
                    title="Label update failed"
                    isInline
                    actionClose={
                      <AlertActionCloseButton
                        onClose={() => setActionError(null)}
                      />
                    }
                  >
                    {actionError}
                  </Alert>
                </StackItem>
              )}
              {resultsView === "detected" ? (
                <StackItem>
                  <Toolbar
                    className={attributeValueFilterToolbarStyle}
                    clearAllFilters={clearAllFilters}
                  >
                    <ToolbarContent>
                      <ToolbarItem>
                        <Dropdown
                          isOpen={isBulkSelectOpen}
                          onOpenChange={setIsBulkSelectOpen}
                          toggle={(toggleRef: Ref<MenuToggleElement>) => (
                            <MenuToggle
                              ref={toggleRef}
                              onClick={() =>
                                setIsBulkSelectOpen((open) => !open)
                              }
                              variant="default"
                              isExpanded={isBulkSelectOpen}
                              splitButtonItems={[
                                <Checkbox
                                  key="select-page-appliances"
                                  id="select-page-detected-appliances"
                                  isChecked={
                                    allPageAppliancesSelected
                                      ? true
                                      : somePageAppliancesSelected
                                        ? null
                                        : false
                                  }
                                  onChange={(_event, checked) => {
                                    if (checked) {
                                      selectApplianceNames(pageApplianceKeys);
                                    } else {
                                      selectApplianceNames([]);
                                    }
                                  }}
                                  aria-label="Select appliances on this page"
                                />,
                              ]}
                            >
                              {bulkSelectToggleLabel}
                            </MenuToggle>
                          )}
                        >
                          <DropdownList>
                            <DropdownItem
                              onClick={() => {
                                selectApplianceNames([]);
                                setIsBulkSelectOpen(false);
                              }}
                            >
                              Deselect all (0 items)
                            </DropdownItem>
                            <DropdownItem
                              onClick={() => {
                                selectApplianceNames(pageApplianceKeys);
                                setIsBulkSelectOpen(false);
                              }}
                            >
                              Select page ({pageApplianceKeys.length} items)
                            </DropdownItem>
                            <DropdownItem
                              onClick={() => {
                                selectApplianceNames(allFilteredApplianceKeys);
                                setIsBulkSelectOpen(false);
                              }}
                            >
                              Select all ({allFilteredApplianceKeys.length}{" "}
                              items)
                            </DropdownItem>
                          </DropdownList>
                        </Dropdown>
                      </ToolbarItem>

                      <ToolbarGroup variant="filter-group">
                        <ToolbarItem>
                          <AttributeValueFilter
                            attributes={filterAttributes}
                            defaultActiveAttributeId="applianceName"
                          />
                        </ToolbarItem>
                      </ToolbarGroup>

                      {agentApi ? (
                        <ToolbarItem>
                          <Dropdown
                            isOpen={isBulkActionsOpen}
                            onOpenChange={setIsBulkActionsOpen}
                            popperProps={{ position: "right" }}
                            onSelect={() => setIsBulkActionsOpen(false)}
                            toggle={(toggleRef: Ref<MenuToggleElement>) => (
                              <MenuToggle
                                ref={toggleRef}
                                onClick={() =>
                                  setIsBulkActionsOpen((open) => !open)
                                }
                                isExpanded={isBulkActionsOpen}
                                variant="secondary"
                              >
                                Actions
                              </MenuToggle>
                            )}
                          >
                            <DropdownList>
                              <DropdownItem
                                isDisabled={
                                  selectedVmIdsForActions.length === 0
                                }
                                onClick={openBulkAddLabels}
                              >
                                Add label
                              </DropdownItem>
                              <DropdownItem
                                isDisabled={
                                  selectedVmIdsForActions.length === 0
                                }
                                onClick={openBulkCreateGroup}
                              >
                                Create group
                              </DropdownItem>
                              <DropdownItem
                                isDisabled={
                                  selectedVmIdsForActions.length === 0
                                }
                                onClick={openBulkAddToGroup}
                              >
                                Add to group
                              </DropdownItem>
                            </DropdownList>
                          </Dropdown>
                        </ToolbarItem>
                      ) : null}

                      <ToolbarItem align={{ default: "alignEnd" }}>
                        <Pagination
                          itemCount={filteredAppliances.length}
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
                    aria-label="Detection results"
                    variant="compact"
                    isExpandable
                  >
                    <Thead>
                      <Tr>
                        <Th />
                        <Th screenReaderText="Select row" />
                        <Th>Appliance name</Th>
                        <Th>Vendor</Th>
                        <Th>Category</Th>
                        <Th>Migration readiness</Th>
                        <Th
                          info={{
                            popover: CONFIDENCE_HELP_TOOLTIP,
                          }}
                        >
                          Confidence
                        </Th>
                        <Th>Virtual machines</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {loading ? (
                        <Tr>
                          <Td colSpan={tableColumnCount}>
                            Loading appliances...
                          </Td>
                        </Tr>
                      ) : filteredAppliances.length === 0 ? (
                        <Tr>
                          <Td colSpan={tableColumnCount}>
                            <AppEmptyState
                              titleText={
                                appliances.length === 0
                                  ? "No virtual appliances were detected on your virtual machines"
                                  : "No appliances match the current filters"
                              }
                              body={
                                appliances.length === 0
                                  ? "Appliances are identified using detection rules against collected VM data."
                                  : "Try adjusting your search criteria."
                              }
                              icon={
                                appliances.length === 0
                                  ? CloudServerIcon
                                  : SearchIcon
                              }
                            />
                          </Td>
                        </Tr>
                      ) : (
                        paginatedAppliances.map((appliance, rowIndex) => {
                          const rule = ruleByApplianceName.get(appliance.name);
                          const verdict = appliance.migrationReadiness
                            ? migrationReadinessToOsvVerdict(
                                appliance.migrationReadiness,
                              )
                            : (rule?.osv_verdict ?? "unknown");
                          const rowKey = getApplianceRowKey(appliance);
                          const isExpanded = expandedApplianceNames.has(rowKey);
                          return (
                            <Fragment key={rowKey}>
                              <Tr>
                                <Td
                                  expand={{
                                    rowIndex,
                                    isExpanded,
                                    onToggle: () =>
                                      toggleApplianceExpanded(rowKey),
                                  }}
                                  className={detectionRulesExpandableTableStyle}
                                />
                                <Td
                                  select={{
                                    rowIndex,
                                    onSelect: (_event, isSelected) =>
                                      toggleApplianceSelected(
                                        appliance,
                                        isSelected,
                                      ),
                                    isSelected:
                                      selectedApplianceNames.has(rowKey),
                                  }}
                                />
                                <Td dataLabel="Appliance name">
                                  {appliance.name}
                                </Td>
                                <Td dataLabel="Vendor">
                                  {getApplicationVendorDisplay(appliance)}
                                </Td>
                                <Td dataLabel="Category">
                                  {appliance.category ?? rule?.category ?? "—"}
                                </Td>
                                <Td dataLabel="Migration readiness">
                                  <Label
                                    color={getOsvVerdictLabelColor(verdict)}
                                  >
                                    {getOsvVerdictLabel(verdict)}
                                  </Label>
                                </Td>
                                <Td dataLabel="Confidence">
                                  {getApplianceConfidenceDisplay(appliance)}
                                </Td>
                                <Td dataLabel="Virtual machines">
                                  {appliance.vmCount > 0 ? (
                                    <Button
                                      variant="link"
                                      isInline
                                      className="pf-v6-u-p-0"
                                      onClick={() =>
                                        toggleApplianceExpanded(rowKey)
                                      }
                                    >
                                      {appliance.vmCount}
                                    </Button>
                                  ) : (
                                    appliance.vmCount
                                  )}
                                </Td>
                              </Tr>
                              {isExpanded ? (
                                <Tr
                                  isExpanded={isExpanded}
                                  aria-label={`Virtual machines for ${appliance.name}`}
                                >
                                  <Td />
                                  <Td colSpan={tableColumnCount - 1} noPadding>
                                    <ExpandableRowContent>
                                      <ApplianceDetectedVmsExpandPanel
                                        appliance={appliance}
                                        agentApi={agentApi}
                                        vmScopeExpression={vmScopeExpression}
                                        onNavigateToVm={onNavigateToVm}
                                        selectedVmIds={selectedVmIds}
                                        onToggleVmSelected={(
                                          vmId,
                                          _rowIndex,
                                          isSelected,
                                        ) =>
                                          toggleVmSelected(
                                            vmId,
                                            appliance,
                                            isSelected,
                                          )
                                        }
                                        onOpenMatchingRules={
                                          openMatchingRulesDrawer
                                        }
                                      />
                                    </ExpandableRowContent>
                                  </Td>
                                </Tr>
                              ) : null}
                            </Fragment>
                          );
                        })
                      )}
                    </Tbody>
                  </Table>
                </StackItem>
              ) : null}
            </DrawerContentBody>
          </DrawerContent>
        </Drawer>
      </Stack>

      <AddLabelsModal
        isOpen={isAddLabelsModalOpen}
        onClose={() => {
          setIsAddLabelsModalOpen(false);
          setActionError(null);
        }}
        onSubmit={handleSubmitLabels}
        selectedVMCount={actionVmIds.length}
        existingLabels={availableLabels}
        currentVMLabels={[]}
        mode="add"
      />
      {agentApi && (
        <>
          <CreateGroupFromSelectionModal
            isOpen={isCreateGroupModalOpen}
            vmIds={actionVmIds}
            onClose={() => setIsCreateGroupModalOpen(false)}
          />
          <AddToGroupModal
            isOpen={isAddToGroupModalOpen}
            vmIds={actionVmIds}
            onClose={() => setIsAddToGroupModalOpen(false)}
          />
        </>
      )}
    </>
  );
};

DetectedAppliancesTab.displayName = "DetectedAppliancesTab";
