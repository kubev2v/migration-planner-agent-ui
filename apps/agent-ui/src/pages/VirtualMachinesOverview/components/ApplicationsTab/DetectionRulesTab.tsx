import {
  Alert,
  Button,
  Checkbox,
  Content,
  ContentVariants,
  Divider,
  Drawer,
  DrawerContent,
  DrawerContentBody,
  Dropdown,
  DropdownItem,
  DropdownList,
  Flex,
  FlexItem,
  Label,
  MenuToggle,
  type MenuToggleElement,
  Pagination,
  Stack,
  StackItem,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from "@patternfly/react-core";
import { EllipsisVIcon, PlusIcon, SearchIcon } from "@patternfly/react-icons";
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
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AppEmptyState } from "../../../../common/components";
import {
  AttributeValueFilter,
  type AttributeValueFilterAttribute,
  attributeValueFilterToolbarStyle,
} from "../../../../common/components/attribute-value-filter";
import {
  getRuleDisplayName,
  getRuleKindLabel,
  getRuleRowKey,
  getRuleStatusLabel,
  getRuleStatusTooltip,
} from "./applianceRuleDisplay";
import {
  buildCloneRuleFormUrl,
  buildCloneRuleJsonUrl,
  buildCreateRuleFormUrl,
  buildCreateRuleJsonUrl,
} from "./applianceRuleRoutes";
import type { ApplianceRule } from "./applianceRulesApi";
import {
  type ApplianceOverview,
  countVmsMatchingApplianceRule,
} from "./appliancesApi";
import { paginateItems } from "./applicationFilters";
import { detectionRulesExpandableTableStyle } from "./detectionResultsTableStyles";
import { RuleConditionsExpandPanel } from "./RuleConditionsExpandPanel";
import { RuleMatchingVmsDrawer } from "./RuleMatchingVmsDrawer";

interface DetectionRulesTabProps {
  rules: ApplianceRule[];
  appliances: ApplianceOverview[];
  matchingVmCountsLoading?: boolean;
  loading?: boolean;
  error?: string | null;
  selectionResetToken?: number;
  onNavigateToVm?: (vmId: string) => void;
  onEditRuleWithForm: (rule: ApplianceRule) => void;
  onDeleteRule: (rule: ApplianceRule) => void;
  onRequestSetRuleActive: (rule: ApplianceRule, active: boolean) => void;
  onRequestBulkDisable: (rules: ApplianceRule[]) => void;
  onRequestBulkEnable: (rules: ApplianceRule[]) => void;
  onRequestBulkDelete: (rules: ApplianceRule[]) => void;
}

const RULE_LABEL_ID_PREFIX = "appliance-rule-label-";

export const DetectionRulesTab: React.FC<DetectionRulesTabProps> = ({
  rules,
  appliances,
  matchingVmCountsLoading = false,
  loading = false,
  error = null,
  selectionResetToken = 0,
  onNavigateToVm,
  onEditRuleWithForm,
  onDeleteRule,
  onRequestSetRuleActive,
  onRequestBulkDisable,
  onRequestBulkEnable,
  onRequestBulkDelete,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;

  const goCreateWithForm = useCallback(() => {
    navigate(buildCreateRuleFormUrl(returnTo));
  }, [navigate, returnTo]);

  const goCreateWithJson = useCallback(() => {
    navigate(buildCreateRuleJsonUrl(returnTo));
  }, [navigate, returnTo]);

  const [nameSearch, setNameSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | "custom" | "default">(
    "all",
  );
  const [statusFilter, setStatusFilter] = useState<
    "all" | "enabled" | "disabled"
  >("all");
  const [openActionsRuleKey, setOpenActionsRuleKey] = useState<string | null>(
    null,
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [isBulkSelectOpen, setIsBulkSelectOpen] = useState(false);
  const [isBulkActionsOpen, setIsBulkActionsOpen] = useState(false);
  const [selectedRuleKeys, setSelectedRuleKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [expandedRuleKeys, setExpandedRuleKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [matchingVmsDrawerRule, setMatchingVmsDrawerRule] =
    useState<ApplianceRule | null>(null);

  const clearRuleSelection = useCallback(() => {
    setSelectedRuleKeys(new Set());
  }, []);

  useEffect(() => {
    if (selectionResetToken > 0) {
      setSelectedRuleKeys(new Set());
    }
  }, [selectionResetToken]);

  const resetPage = useCallback(() => setPage(1), []);

  const toggleRuleExpanded = useCallback((key: string) => {
    setExpandedRuleKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const filteredRules = useMemo(() => {
    const search = nameSearch.trim().toLowerCase();
    return rules.filter((rule) => {
      if (kindFilter !== "all" && rule.kind !== kindFilter) {
        return false;
      }
      if (statusFilter === "enabled" && !rule.active) {
        return false;
      }
      if (statusFilter === "disabled" && rule.active) {
        return false;
      }
      if (!search) {
        return true;
      }
      return (
        rule.name.toLowerCase().includes(search) ||
        getRuleDisplayName(rule).toLowerCase().includes(search)
      );
    });
  }, [kindFilter, nameSearch, rules, statusFilter]);

  const paginatedRules = useMemo(
    () => paginateItems(filteredRules, page, pageSize),
    [filteredRules, page, pageSize],
  );

  const rulesByKey = useMemo(() => {
    const map = new Map<string, ApplianceRule>();
    for (const rule of rules) {
      map.set(getRuleRowKey(rule), rule);
    }
    return map;
  }, [rules]);

  const selectedRules = useMemo(
    () =>
      [...selectedRuleKeys]
        .map((key) => rulesByKey.get(key))
        .filter((rule): rule is ApplianceRule => rule !== undefined),
    [rulesByKey, selectedRuleKeys],
  );

  const pageRuleKeys = useMemo(
    () => paginatedRules.map((rule) => getRuleRowKey(rule)),
    [paginatedRules],
  );

  const allFilteredKeys = useMemo(
    () => filteredRules.map((rule) => getRuleRowKey(rule)),
    [filteredRules],
  );

  const allPageSelected =
    pageRuleKeys.length > 0 &&
    pageRuleKeys.every((key) => selectedRuleKeys.has(key));
  const somePageSelected =
    pageRuleKeys.some((key) => selectedRuleKeys.has(key)) && !allPageSelected;

  const toggleRuleSelection = useCallback(
    (key: string, isSelected: boolean) => {
      setSelectedRuleKeys((current) => {
        const next = new Set(current);
        if (isSelected) {
          next.add(key);
        } else {
          next.delete(key);
        }
        return next;
      });
    },
    [],
  );

  const selectRuleKeys = useCallback((keys: string[]) => {
    setSelectedRuleKeys(new Set(keys));
  }, []);

  const activeSelectedRules = useMemo(
    () => selectedRules.filter((rule) => rule.active),
    [selectedRules],
  );
  const inactiveSelectedRules = useMemo(
    () => selectedRules.filter((rule) => !rule.active),
    [selectedRules],
  );
  const allSelectedInactive =
    selectedRules.length > 0 &&
    inactiveSelectedRules.length === selectedRules.length;
  const customSelectedRules = useMemo(
    () => selectedRules.filter((rule) => rule.kind === "custom" && rule.id),
    [selectedRules],
  );
  const selectionIncludesBuiltIn = selectedRules.some(
    (rule) => rule.kind === "default",
  );
  const canBulkDelete =
    selectedRules.length > 0 &&
    !selectionIncludesBuiltIn &&
    customSelectedRules.length > 0;

  const filterAttributes = useMemo((): AttributeValueFilterAttribute[] => {
    const kindSelections =
      kindFilter === "all"
        ? []
        : kindFilter === "custom"
          ? ["custom"]
          : ["default"];
    const statusSelections =
      statusFilter === "all"
        ? []
        : statusFilter === "enabled"
          ? ["enabled"]
          : ["disabled"];

    return [
      {
        id: "ruleName",
        label: "Rule name",
        type: "text",
        placeholder: "Search by rule name",
        value: nameSearch,
        onChange: (value: string) => {
          setNameSearch(value);
          clearRuleSelection();
          resetPage();
        },
      },
      {
        id: "ruleType",
        label: "Rule type",
        type: "checkbox",
        options: [
          { value: "custom", label: "Custom" },
          { value: "default", label: "Built-in" },
        ],
        selections: kindSelections,
        onSelectionsChange: (selections: string[]) => {
          if (selections.length === 0 || selections.length === 2) {
            setKindFilter("all");
          } else if (selections.includes("custom")) {
            setKindFilter("custom");
          } else {
            setKindFilter("default");
          }
          clearRuleSelection();
          resetPage();
        },
      },
      {
        id: "status",
        label: "Status",
        type: "checkbox",
        options: [
          { value: "enabled", label: "Enabled" },
          { value: "disabled", label: "Disabled" },
        ],
        selections: statusSelections,
        onSelectionsChange: (selections: string[]) => {
          if (selections.length === 0 || selections.length === 2) {
            setStatusFilter("all");
          } else if (selections.includes("enabled")) {
            setStatusFilter("enabled");
          } else {
            setStatusFilter("disabled");
          }
          clearRuleSelection();
          resetPage();
        },
      },
    ];
  }, [clearRuleSelection, kindFilter, nameSearch, resetPage, statusFilter]);

  const columnCount = 10;

  const closeMatchingVmsDrawer = useCallback(() => {
    setMatchingVmsDrawerRule(null);
  }, []);

  const openMatchingVmsDrawer = useCallback((rule: ApplianceRule) => {
    setMatchingVmsDrawerRule(rule);
  }, []);

  const matchingVmsPanelContent = matchingVmsDrawerRule ? (
    <RuleMatchingVmsDrawer
      key={getRuleRowKey(matchingVmsDrawerRule)}
      rule={matchingVmsDrawerRule}
      appliances={appliances}
      onClose={closeMatchingVmsDrawer}
      onNavigateToVm={onNavigateToVm}
    />
  ) : null;

  const bulkSelectToggleLabel =
    selectedRuleKeys.size > 0 ? `${selectedRuleKeys.size} selected` : "";

  return (
    <Drawer isExpanded={matchingVmsDrawerRule !== null} isInline position="end">
      <DrawerContent panelContent={matchingVmsPanelContent}>
        <DrawerContentBody>
          <Stack hasGutter>
            <StackItem>
              <Content component={ContentVariants.p}>
                Rules identify potential appliances from collected VM data. VMs
                can match multiple rules, so matching counts may overlap.
              </Content>
            </StackItem>

            {error && (
              <StackItem>
                <Alert variant="danger" title="Error loading appliance rules">
                  {error}
                </Alert>
              </StackItem>
            )}

            <StackItem>
              <Toolbar className={attributeValueFilterToolbarStyle}>
                <ToolbarContent>
                  <ToolbarItem>
                    <Dropdown
                      isOpen={isBulkSelectOpen}
                      onOpenChange={setIsBulkSelectOpen}
                      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                        <MenuToggle
                          ref={toggleRef}
                          onClick={() => setIsBulkSelectOpen((open) => !open)}
                          variant="default"
                          isExpanded={isBulkSelectOpen}
                          splitButtonItems={[
                            <Checkbox
                              key="select-page-rules"
                              id="select-page-appliance-rules"
                              isChecked={
                                allPageSelected
                                  ? true
                                  : somePageSelected
                                    ? null
                                    : false
                              }
                              onChange={(_event, checked) => {
                                if (checked) {
                                  selectRuleKeys(pageRuleKeys);
                                } else {
                                  selectRuleKeys([]);
                                }
                              }}
                              aria-label="Select rules on this page"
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
                            selectRuleKeys([]);
                            setIsBulkSelectOpen(false);
                          }}
                        >
                          Deselect all (0 items)
                        </DropdownItem>
                        <DropdownItem
                          onClick={() => {
                            selectRuleKeys(pageRuleKeys);
                            setIsBulkSelectOpen(false);
                          }}
                        >
                          Select page ({pageRuleKeys.length} items)
                        </DropdownItem>
                        <DropdownItem
                          onClick={() => {
                            selectRuleKeys(allFilteredKeys);
                            setIsBulkSelectOpen(false);
                          }}
                        >
                          Select all ({allFilteredKeys.length} items)
                        </DropdownItem>
                      </DropdownList>
                    </Dropdown>
                  </ToolbarItem>

                  <ToolbarGroup variant="filter-group">
                    <ToolbarItem>
                      <AttributeValueFilter
                        attributes={filterAttributes}
                        defaultActiveAttributeId="ruleName"
                      />
                    </ToolbarItem>
                  </ToolbarGroup>

                  <ToolbarItem>
                    <Dropdown
                      isOpen={isCreateMenuOpen}
                      onOpenChange={(open) => setIsCreateMenuOpen(open)}
                      popperProps={{ position: "right" }}
                      onSelect={() => setIsCreateMenuOpen(false)}
                      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                        <MenuToggle
                          ref={toggleRef}
                          onClick={() => setIsCreateMenuOpen((open) => !open)}
                          isExpanded={isCreateMenuOpen}
                          variant="primary"
                          icon={<PlusIcon />}
                        >
                          Create rule
                        </MenuToggle>
                      )}
                    >
                      <DropdownList>
                        <DropdownItem onClick={goCreateWithForm}>
                          With form
                        </DropdownItem>
                        <DropdownItem onClick={goCreateWithJson}>
                          With JSON
                        </DropdownItem>
                      </DropdownList>
                    </Dropdown>
                  </ToolbarItem>

                  <ToolbarItem>
                    <Dropdown
                      isOpen={isBulkActionsOpen}
                      onOpenChange={setIsBulkActionsOpen}
                      popperProps={{ position: "right" }}
                      onSelect={() => setIsBulkActionsOpen(false)}
                      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                        <MenuToggle
                          ref={toggleRef}
                          onClick={() => setIsBulkActionsOpen((open) => !open)}
                          isExpanded={isBulkActionsOpen}
                          variant="secondary"
                        >
                          Actions
                        </MenuToggle>
                      )}
                    >
                      <DropdownList>
                        {allSelectedInactive ? (
                          <DropdownItem
                            isDisabled={inactiveSelectedRules.length === 0}
                            onClick={() =>
                              onRequestBulkEnable(inactiveSelectedRules)
                            }
                          >
                            Enable selected rules
                          </DropdownItem>
                        ) : (
                          <DropdownItem
                            isDisabled={activeSelectedRules.length === 0}
                            onClick={() =>
                              onRequestBulkDisable(activeSelectedRules)
                            }
                          >
                            Disable selected rules
                          </DropdownItem>
                        )}
                        <DropdownItem
                          isDisabled={!canBulkDelete}
                          title={
                            selectionIncludesBuiltIn
                              ? "Built-in rules cannot be deleted. Deselect them to delete custom rules."
                              : undefined
                          }
                          isDanger={canBulkDelete}
                          onClick={() =>
                            onRequestBulkDelete(customSelectedRules)
                          }
                        >
                          Delete selected rules
                        </DropdownItem>
                      </DropdownList>
                    </Dropdown>
                  </ToolbarItem>

                  <ToolbarItem align={{ default: "alignEnd" }}>
                    <Pagination
                      itemCount={filteredRules.length}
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
                aria-label="Appliance detection rules"
                variant="compact"
                isExpandable
              >
                <Thead>
                  <Tr>
                    <Th width={40} />
                    <Th screenReaderText="Select row" />
                    <Th>Rule name</Th>
                    <Th>Appliance family</Th>
                    <Th>Vendor</Th>
                    <Th>Category</Th>
                    <Th>Detection criteria</Th>
                    <Th>Matching VMs</Th>
                    <Th>Status</Th>
                    <Th screenReaderText="Actions" />
                  </Tr>
                </Thead>
                <Tbody>
                  {loading ? (
                    <Tr>
                      <Td colSpan={columnCount}>Loading detection rules...</Td>
                    </Tr>
                  ) : filteredRules.length === 0 ? (
                    <Tr>
                      <Td colSpan={columnCount}>
                        <AppEmptyState
                          titleText={
                            rules.length === 0
                              ? "No appliance detection rules are available"
                              : "No rules match the current filters"
                          }
                          body={
                            rules.length === 0
                              ? "Create a custom rule to identify appliances in your environment."
                              : "Try adjusting your search or rule type filter."
                          }
                          icon={SearchIcon}
                        />
                      </Td>
                    </Tr>
                  ) : (
                    paginatedRules.map((rule, rowIndex) => {
                      const rowKey = getRuleRowKey(rule);
                      const isExpanded = expandedRuleKeys.has(rowKey);
                      const matchingVms = countVmsMatchingApplianceRule(
                        appliances,
                        rule,
                      );
                      const ruleLabelId = `${RULE_LABEL_ID_PREFIX}${rowIndex}`;
                      const isCustom = rule.kind === "custom" && rule.id;
                      const actionsOpen = openActionsRuleKey === rowKey;

                      const matchingVmsDisplay = matchingVmCountsLoading
                        ? "…"
                        : matchingVms === null
                          ? "—"
                          : String(matchingVms);
                      const canOpenMatchingVmsDrawer =
                        matchingVms !== null && !matchingVmCountsLoading;
                      const conditionsPanelId = `appliance-rule-conditions-${rowKey}`;

                      return (
                        <Fragment key={rowKey}>
                          <Tr>
                            <Td
                              expand={{
                                rowIndex,
                                isExpanded,
                                onToggle: () => toggleRuleExpanded(rowKey),
                              }}
                              className={detectionRulesExpandableTableStyle}
                            />
                            <Td
                              select={{
                                rowIndex,
                                onSelect: (_event, isSelected) =>
                                  toggleRuleSelection(rowKey, isSelected),
                                isSelected: selectedRuleKeys.has(rowKey),
                              }}
                            />
                            <Td dataLabel="Rule name">
                              <Flex
                                alignItems={{ default: "alignItemsCenter" }}
                                spaceItems={{ default: "spaceItemsSm" }}
                              >
                                <FlexItem>
                                  <span id={ruleLabelId}>
                                    {getRuleDisplayName(rule)}
                                  </span>
                                </FlexItem>
                                <FlexItem>
                                  <Label
                                    color={
                                      rule.kind === "custom" ? "blue" : "grey"
                                    }
                                    isCompact
                                  >
                                    {getRuleKindLabel(rule.kind)}
                                  </Label>
                                </FlexItem>
                              </Flex>
                            </Td>
                            <Td dataLabel="Appliance family">{rule.name}</Td>
                            <Td dataLabel="Vendor">{rule.vendor}</Td>
                            <Td dataLabel="Category">{rule.category}</Td>
                            <Td dataLabel="Detection criteria">
                              <Button
                                variant="link"
                                isInline
                                aria-expanded={isExpanded}
                                aria-controls={conditionsPanelId}
                                onClick={() => toggleRuleExpanded(rowKey)}
                                className="pf-v6-u-p-0"
                              >
                                {rule.conditions.length}
                              </Button>
                            </Td>
                            <Td dataLabel="Matching VMs">
                              {canOpenMatchingVmsDrawer ? (
                                <Button
                                  variant="link"
                                  isInline
                                  onClick={() => openMatchingVmsDrawer(rule)}
                                  className="pf-v6-u-p-0"
                                >
                                  {matchingVmsDisplay}
                                </Button>
                              ) : (
                                matchingVmsDisplay
                              )}
                            </Td>
                            <Td dataLabel="Status">
                              <Label
                                color={rule.active ? "green" : "grey"}
                                isCompact
                                title={getRuleStatusTooltip(rule)}
                              >
                                {getRuleStatusLabel(rule)}
                              </Label>
                            </Td>
                            <Td isActionCell dataLabel="Actions">
                              <Dropdown
                                isOpen={actionsOpen}
                                onOpenChange={(open) =>
                                  setOpenActionsRuleKey(open ? rowKey : null)
                                }
                                popperProps={{ position: "right" }}
                                onSelect={() => setOpenActionsRuleKey(null)}
                                toggle={(
                                  toggleRef: React.Ref<MenuToggleElement>,
                                ) => (
                                  <MenuToggle
                                    ref={toggleRef}
                                    variant="plain"
                                    aria-label={`Actions for ${rule.name}`}
                                    onClick={() =>
                                      setOpenActionsRuleKey((current) =>
                                        current === rowKey ? null : rowKey,
                                      )
                                    }
                                    isExpanded={actionsOpen}
                                  >
                                    <EllipsisVIcon />
                                  </MenuToggle>
                                )}
                              >
                                <DropdownList>
                                  {isCustom ? (
                                    <DropdownItem
                                      onClick={() => onEditRuleWithForm(rule)}
                                    >
                                      Edit rule
                                    </DropdownItem>
                                  ) : null}
                                  {rule.active ? (
                                    <DropdownItem
                                      onClick={() =>
                                        onRequestSetRuleActive(rule, false)
                                      }
                                    >
                                      Disable rule
                                    </DropdownItem>
                                  ) : (
                                    <DropdownItem
                                      onClick={() =>
                                        onRequestSetRuleActive(rule, true)
                                      }
                                    >
                                      Enable rule
                                    </DropdownItem>
                                  )}
                                  <DropdownItem
                                    onClick={() =>
                                      navigate(
                                        buildCloneRuleFormUrl(
                                          returnTo,
                                          rule.id ?? rule.name,
                                        ),
                                      )
                                    }
                                  >
                                    Clone with form
                                  </DropdownItem>
                                  <DropdownItem
                                    onClick={() =>
                                      navigate(
                                        buildCloneRuleJsonUrl(
                                          returnTo,
                                          rule.id ?? rule.name,
                                        ),
                                      )
                                    }
                                  >
                                    Clone with JSON
                                  </DropdownItem>
                                  {isCustom ? (
                                    <>
                                      <Divider component="li" />
                                      <DropdownItem
                                        onClick={() => onDeleteRule(rule)}
                                        isDanger
                                      >
                                        Delete rule
                                      </DropdownItem>
                                    </>
                                  ) : null}
                                </DropdownList>
                              </Dropdown>
                            </Td>
                          </Tr>
                          {isExpanded ? (
                            <Tr isExpanded={isExpanded}>
                              <Td />
                              <Td colSpan={columnCount - 1} noPadding>
                                <div id={conditionsPanelId}>
                                  <ExpandableRowContent>
                                    <RuleConditionsExpandPanel rule={rule} />
                                  </ExpandableRowContent>
                                </div>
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
          </Stack>
        </DrawerContentBody>
      </DrawerContent>
    </Drawer>
  );
};

DetectionRulesTab.displayName = "DetectionRulesTab";
