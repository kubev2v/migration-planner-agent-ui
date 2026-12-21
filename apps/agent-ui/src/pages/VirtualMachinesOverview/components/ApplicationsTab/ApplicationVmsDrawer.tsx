import { css } from "@emotion/css";
import {
  Button,
  DrawerActions,
  DrawerCloseButton,
  DrawerHead,
  DrawerPanelBody,
  DrawerPanelContent,
  Dropdown,
  DropdownItem,
  DropdownList,
  Flex,
  Label,
  LabelGroup,
  MenuToggle,
  type MenuToggleElement,
  SearchInput,
  Spinner,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from "@patternfly/react-core";
import { SearchIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type React from "react";
import { useCallback, useMemo, useState } from "react";
import type { DefaultApiInterface } from "../../../../api/agentApi";
import { AppEmptyState } from "../../../../common/components";
import { useGetApplicationDrawerVmsQuery } from "../../../../store/api/vmsEndpoints";
import { getSdkErrorMessage } from "../../../../store/baseQuery";
import { GroupsList } from "../../../Groups/components/GroupsList";
import type { VirtualMachineWithGroupItems } from "../../../Groups/utils/vmGroupMembership";
import { getVmTags } from "../../virtualMachineParsing";
import { filterVmsBySearch } from "./applicationFilters";
import type { ApplicationOverview } from "./applicationsApi";

const styles = {
  drawerPanel: css`
    min-width: 640px;
  `,
  toolbar: css`
    margin-bottom: var(--pf-t--global--spacer--md);
  `,
  vmSearchInput: css`
    min-width: 15rem;
  `,
  loadErrorState: css`
    margin-bottom: var(--pf-t--global--spacer--md);
  `,
};

interface ApplicationVmsDrawerProps {
  application: ApplicationOverview;
  agentApi?: DefaultApiInterface;
  /** When set (group view), restrict drawer VMs to this membership filter. */
  scopeExpression?: string;
  onClose: () => void;
  onNavigateToVm?: (vmId: string) => void;
  onViewInVmList?: (applicationName: string) => void;
  onAddLabels?: (vmIds: string[]) => void;
  onCreateGroup?: (vmIds: string[]) => void;
  onAddToGroup?: (vmIds: string[]) => void;
  /** When set to `appliance`, VMs are resolved via vApp product name filters. */
  matchKind?: "application" | "appliance";
  /** When set, appliance VMs resolve by id instead of vApp product name. */
  applianceVmIds?: string[];
}

export const ApplicationVmsDrawer: React.FC<ApplicationVmsDrawerProps> = ({
  application,
  agentApi,
  scopeExpression,
  onClose,
  onNavigateToVm,
  onViewInVmList,
  onAddLabels,
  onCreateGroup,
  onAddToGroup,
  matchKind = "application",
  applianceVmIds,
}) => {
  const [vmSearch, setVmSearch] = useState("");
  const [selectedVmIds, setSelectedVmIds] = useState<Set<string>>(new Set());
  const [isActionsOpen, setIsActionsOpen] = useState(false);

  // Without an agent, group membership can't be resolved — fall back to the
  // bare VM records the application already carries.
  const noAgentVms = useMemo<VirtualMachineWithGroupItems[]>(
    () =>
      application.vms.map((vm) => ({
        id: vm.id,
        name: vm.name,
        vCenterID: "",
        vCenterState: "",
        cluster: "",
        datacenter: "",
        diskSize: 0,
        memory: 0,
        issueCount: 0,
        migratable: false,
        metadata: {},
        groupItems: [],
      })),
    [application.vms],
  );

  // The drawer's VMs are a cache entry tagged Vms:LIST / VmLabels / Group:LIST,
  // so a label or group change refetches it automatically — no remount hack.
  const {
    data: fetchedVms,
    isLoading: loadingVms,
    error: queryError,
  } = useGetApplicationDrawerVmsQuery(
    {
      applicationName: application.name,
      scopeExpression,
      matchKind,
      applianceVmIds,
    },
    { skip: !agentApi },
  );

  const drawerVms = agentApi ? (fetchedVms ?? []) : noAgentVms;
  const loadError = queryError
    ? getSdkErrorMessage(queryError, "Failed to load virtual machines.")
    : null;

  const filteredVms = useMemo(
    () => filterVmsBySearch(drawerVms, vmSearch),
    [drawerVms, vmSearch],
  );

  const selectedVmIdList = useMemo(
    () => Array.from(selectedVmIds),
    [selectedVmIds],
  );

  const selectableVmIds = useMemo(
    () => drawerVms.map((vm) => vm.id),
    [drawerVms],
  );
  const selectedSelectableCount = selectableVmIds.filter((id) =>
    selectedVmIds.has(id),
  ).length;
  const areAllSelected =
    selectableVmIds.length > 0 &&
    selectedSelectableCount === selectableVmIds.length;
  const areSomeSelected =
    selectedSelectableCount > 0 &&
    selectedSelectableCount < selectableVmIds.length;

  const toggleVmSelection = useCallback((vmId: string, isSelected: boolean) => {
    setSelectedVmIds((prev) => {
      const next = new Set(prev);
      if (isSelected) {
        next.add(vmId);
      } else {
        next.delete(vmId);
      }
      return next;
    });
  }, []);

  const selectAllVms = useCallback(
    (isSelecting: boolean) => {
      setSelectedVmIds(
        isSelecting ? new Set(selectableVmIds) : new Set<string>(),
      );
    },
    [selectableVmIds],
  );

  const actionsLabel =
    selectedVmIds.size > 0 ? `Actions (${selectedVmIds.size})` : "Actions";

  return (
    <DrawerPanelContent className={styles.drawerPanel}>
      <DrawerHead>
        <Title headingLevel="h2" size="xl">
          VMs with {application.name}
        </Title>
        <DrawerActions>
          <DrawerCloseButton onClick={onClose} />
        </DrawerActions>
      </DrawerHead>
      <DrawerPanelBody>
        <Toolbar className={styles.toolbar}>
          <ToolbarContent>
            <ToolbarGroup variant="filter-group">
              <ToolbarItem>
                <SearchInput
                  placeholder="Find by virtual machine name"
                  value={vmSearch}
                  onChange={(_event, value) => setVmSearch(value)}
                  onClear={() => setVmSearch("")}
                  className={styles.vmSearchInput}
                />
              </ToolbarItem>
              <ToolbarItem>
                <Dropdown
                  isOpen={isActionsOpen}
                  onSelect={() => setIsActionsOpen(false)}
                  onOpenChange={setIsActionsOpen}
                  toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                    <MenuToggle
                      ref={toggleRef}
                      onClick={() => setIsActionsOpen((open) => !open)}
                      isExpanded={isActionsOpen}
                      variant="secondary"
                    >
                      {actionsLabel}
                    </MenuToggle>
                  )}
                  popperProps={{ position: "right" }}
                >
                  <DropdownList>
                    <DropdownItem
                      key="add-label"
                      isDisabled={selectedVmIds.size === 0 || !onAddLabels}
                      onClick={() => onAddLabels?.(selectedVmIdList)}
                    >
                      Add label
                    </DropdownItem>
                    <DropdownItem
                      key="create-group"
                      isDisabled={selectedVmIds.size === 0 || !onCreateGroup}
                      onClick={() => onCreateGroup?.(selectedVmIdList)}
                    >
                      Create group
                    </DropdownItem>
                    <DropdownItem
                      key="add-to-group"
                      isDisabled={selectedVmIds.size === 0 || !onAddToGroup}
                      onClick={() => onAddToGroup?.(selectedVmIdList)}
                    >
                      Add to group
                    </DropdownItem>
                  </DropdownList>
                </Dropdown>
              </ToolbarItem>
            </ToolbarGroup>
            <ToolbarItem align={{ default: "alignEnd" }}>
              <Button
                variant="link"
                isInline
                onClick={() => onViewInVmList?.(application.name)}
              >
                View in VM list
              </Button>
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>

        {loadError && (
          <div className={styles.loadErrorState}>
            <AppEmptyState
              titleText="Unable to load virtual machines"
              body={loadError}
              status="danger"
              wrapInBullseye={false}
            />
          </div>
        )}

        {loadingVms ? (
          <Flex
            alignItems={{ default: "alignItemsCenter" }}
            gap={{ default: "gapSm" }}
          >
            <Spinner size="md" />
            <span>Loading virtual machines...</span>
          </Flex>
        ) : filteredVms.length === 0 ? (
          <AppEmptyState
            titleText="No virtual machines match this search criteria"
            body="Try a different search term or clear the search field."
            icon={SearchIcon}
          />
        ) : (
          <Table
            aria-label={`Virtual machines running ${application.name}`}
            variant="compact"
          >
            <Thead>
              <Tr>
                <Th
                  select={{
                    onSelect: (_event, isSelecting) =>
                      selectAllVms(isSelecting),
                    isSelected: areAllSelected,
                    isIndeterminate: areSomeSelected,
                  }}
                  aria-label="Select all virtual machines"
                />
                <Th>Virtual machine name</Th>
                <Th>Labels</Th>
                <Th>Groups</Th>
              </Tr>
            </Thead>
            <Tbody>
              {filteredVms.map((vm, rowIndex) => (
                <Tr key={vm.id}>
                  <Td
                    select={{
                      rowIndex,
                      onSelect: (_event, isSelected) =>
                        toggleVmSelection(vm.id, isSelected),
                      isSelected: selectedVmIds.has(vm.id),
                    }}
                  />
                  <Td dataLabel="Virtual machine name">
                    {onNavigateToVm ? (
                      <Button
                        variant="link"
                        isInline
                        onClick={() => onNavigateToVm(vm.id)}
                      >
                        {vm.name}
                      </Button>
                    ) : (
                      vm.name
                    )}
                  </Td>
                  <Td dataLabel="Labels">
                    {(() => {
                      const vmTags = getVmTags(vm);
                      return vmTags.length > 0 ? (
                        <LabelGroup numLabels={3}>
                          {vmTags.map((label) => (
                            <Label key={label} isCompact>
                              {label}
                            </Label>
                          ))}
                        </LabelGroup>
                      ) : (
                        "–"
                      );
                    })()}
                  </Td>
                  <Td dataLabel="Groups">
                    {vm.groupItems.length > 0 ? (
                      <GroupsList groups={vm.groupItems} />
                    ) : (
                      "–"
                    )}
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </DrawerPanelBody>
    </DrawerPanelContent>
  );
};

ApplicationVmsDrawer.displayName = "ApplicationVmsDrawer";
