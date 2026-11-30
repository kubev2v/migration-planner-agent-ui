import type { VirtualMachine } from "@openshift-migration-advisor/agent-sdk";
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownList,
  Flex,
  Label,
  LabelGroup,
  MenuToggle,
  type MenuToggleElement,
  Spinner,
  Tooltip,
} from "@patternfly/react-core";
import { EllipsisVIcon, SearchIcon } from "@patternfly/react-icons";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type React from "react";
import { AppEmptyState } from "../../../../common/components";
import { GroupsList } from "../../../Groups/components/GroupsList";
import type { GroupListItem } from "../../../Groups/utils/vmGroupMembership";
import {
  getMigrationExcluded,
  getVmGuestOs,
  getVmTags,
  getVmVSphereAnnotation,
  getVmVSphereTags,
} from "../../virtualMachineParsing";
import { formatMetric } from "./VMUtilizationMetrics";
import { getDeepInspectionEnablementForVmAction } from "./vmInspectionUtils";
import {
  renderVmInspectionStatus,
  renderVmStatus,
} from "./vmTableCellRenderers";
import {
  formatDiskSize,
  formatMemorySize,
  getColumnModifier,
  type VMTableVariantUI,
} from "./vmTableShared";
import type { VMTableLogic } from "./vmTableTypes";

type VirtualMachineListUtilization = VirtualMachine & {
  utilization_cpu_max?: number;
  utilization_mem_max?: number;
  utilization_disk?: number;
};

const getListVmUtilization = (
  vm: VirtualMachine,
  field: keyof Pick<
    VirtualMachineListUtilization,
    "utilization_cpu_max" | "utilization_mem_max" | "utilization_disk"
  >,
): number | undefined => (vm as VirtualMachineListUtilization)[field];

export interface VMTableGridProps {
  logic: VMTableLogic;
  variantUI: VMTableVariantUI;
  loading: boolean;
  vms: VirtualMachine[];
  selectedVMs: Set<string>;
  isGroupRowActions: boolean;
  onVMClick?: (vmId: string) => void;
  onVMApplicationsClick?: (vmId: string) => void;
  onVMIssuesClick?: (vmId: string) => void;
  onRunDeepInspection?: (includeVmId?: string) => void;
  onExcludeFromReports?: (vmIds: string[]) => Promise<void>;
  onIncludeInReports?: (vmIds: string[]) => Promise<void>;
  onEditLabels?: (vmIds: string[]) => void;
  onAddToGroup?: (vmIds: string[]) => void;
  onRemoveFromGroup?: (vmIds: string[]) => void;
  openCancelInspectionConfirm: (vmId: string) => void;
  cancelingInspectionVmIds?: Set<string>;
  inspectionContextVms?: VirtualMachine[];
  selectionContextLoadFailed?: boolean;
}

export const VMTableGrid: React.FC<VMTableGridProps> = ({
  logic,
  variantUI,
  loading,
  vms,
  selectedVMs,
  isGroupRowActions,
  onVMClick,
  onVMApplicationsClick,
  onVMIssuesClick,
  onRunDeepInspection,
  onExcludeFromReports,
  onIncludeInReports,
  onEditLabels,
  onAddToGroup,
  onRemoveFromGroup,
  openCancelInspectionConfirm,
  cancelingInspectionVmIds,
  inspectionContextVms,
  selectionContextLoadFailed = false,
}) => {
  const {
    columns,
    getSortParams,
    displayVMs,
    isColumnVisible,
    onSelectVM,
    openActionMenuId,
    setOpenActionMenuId,
  } = logic;

  const { hideToolbarActions, disableVmNavigation } = variantUI;
  const inspectionVms = inspectionContextVms ?? vms;

  return (
    <Table
      aria-label="Virtual machines table"
      variant="compact"
      borders={false}
      isStickyHeader
    >
      <Thead>
        <Tr>
          <Th screenReaderText="Select" />
          {columns.map((column, index) => (
            <Th
              key={column.key}
              sort={
                column.sortable ? getSortParams(column.key, index) : undefined
              }
              modifier={getColumnModifier(column.key)}
            >
              {column.label}
            </Th>
          ))}
          {!hideToolbarActions && (
            <Th modifier="fitContent" screenReaderText="Actions" />
          )}
        </Tr>
      </Thead>
      <Tbody>
        {loading && vms.length === 0 ? (
          <Tr>
            <Td colSpan={columns.length + (hideToolbarActions ? 1 : 2)}>
              <Flex
                alignItems={{ default: "alignItemsCenter" }}
                gap={{ default: "gapSm" }}
              >
                <Spinner size="md" />
                <span>Loading virtual machines...</span>
              </Flex>
            </Td>
          </Tr>
        ) : vms.length === 0 ? (
          <Tr>
            <Td colSpan={columns.length + (hideToolbarActions ? 1 : 2)}>
              <AppEmptyState
                titleText="No virtual machines found"
                body="Try adjusting your filters or search criteria."
                icon={SearchIcon}
              />
            </Td>
          </Tr>
        ) : (
          displayVMs.map((vm, rowIndex) => {
            const groupItems: GroupListItem[] =
              "groupItems" in vm &&
              Array.isArray((vm as { groupItems?: unknown }).groupItems)
                ? (vm as { groupItems: GroupListItem[] }).groupItems
                : [];
            const applicationNames: string[] =
              "applicationNames" in vm &&
              Array.isArray(
                (vm as { applicationNames?: unknown }).applicationNames,
              )
                ? (vm as { applicationNames: string[] }).applicationNames
                : [];
            return (
              <Tr key={vm.id}>
                <Td
                  select={{
                    rowIndex,
                    onSelect: (_event, isSelected) =>
                      onSelectVM(vm, isSelected),
                    isSelected: selectedVMs.has(vm.id),
                  }}
                />
                {isColumnVisible("name") && (
                  <Td dataLabel="Name" modifier="truncate">
                    {onVMClick && !disableVmNavigation ? (
                      <Tooltip content={vm.name}>
                        <Button
                          variant="link"
                          isInline
                          onClick={() => onVMClick(vm.id)}
                        >
                          {vm.name}
                        </Button>
                      </Tooltip>
                    ) : (
                      <Tooltip content={vm.name}>
                        <span>{vm.name}</span>
                      </Tooltip>
                    )}
                    {getMigrationExcluded(vm) && (
                      <div style={{ marginTop: "4px" }}>
                        <Label isCompact color="grey">
                          Excluded
                        </Label>
                      </div>
                    )}
                  </Td>
                )}
                {isColumnVisible("labels") && (
                  <Td dataLabel="Labels">
                    {(() => {
                      const vmLabels = getVmTags(vm);
                      if (vmLabels.length > 0) {
                        return (
                          <LabelGroup numLabels={5}>
                            {vmLabels.map((lbl: string) => (
                              <Label key={lbl} isCompact>
                                {lbl}
                              </Label>
                            ))}
                          </LabelGroup>
                        );
                      }
                      return "–";
                    })()}
                  </Td>
                )}
                {isColumnVisible("vsphereTags") && (
                  <Td dataLabel="vSphere tags">
                    {(() => {
                      const vsphereTags = getVmVSphereTags(vm);
                      if (vsphereTags.length > 0) {
                        return (
                          <LabelGroup numLabels={5}>
                            {vsphereTags.map((tag) => (
                              <Label key={tag} isCompact>
                                {tag}
                              </Label>
                            ))}
                          </LabelGroup>
                        );
                      }
                      return "–";
                    })()}
                  </Td>
                )}
                {isColumnVisible("vsphereAnnotation") && (
                  <Td dataLabel="vSphere annotation" modifier="truncate">
                    {(() => {
                      const annotation = getVmVSphereAnnotation(vm);
                      if (annotation) {
                        return (
                          <Tooltip content={annotation}>
                            <span>{annotation}</span>
                          </Tooltip>
                        );
                      }
                      return "–";
                    })()}
                  </Td>
                )}
                {isColumnVisible("groups") && (
                  <Td dataLabel="Groups">
                    {groupItems.length > 0 ? (
                      <GroupsList groups={groupItems} />
                    ) : (
                      "–"
                    )}
                  </Td>
                )}
                {isColumnVisible("applications") && (
                  <Td dataLabel="Applications" modifier="fitContent">
                    {applicationNames.length > 0 &&
                    onVMApplicationsClick &&
                    !disableVmNavigation ? (
                      <Button
                        variant="link"
                        isInline
                        onClick={() => onVMApplicationsClick(vm.id)}
                      >
                        {applicationNames.length}
                      </Button>
                    ) : applicationNames.length > 0 ? (
                      applicationNames.length
                    ) : (
                      "–"
                    )}
                  </Td>
                )}
                {isColumnVisible("vCenterState") && (
                  <Td dataLabel="Status">{renderVmStatus(vm)}</Td>
                )}
                {isColumnVisible("migratable") && (
                  <Td dataLabel="Migration Readiness" modifier="fitContent">
                    {vm.migratable === true
                      ? "Ready"
                      : vm.migratable === false
                        ? "Not ready"
                        : "Unknown"}
                  </Td>
                )}
                {isColumnVisible("id") && <Td dataLabel="ID">{vm.id}</Td>}

                {isColumnVisible("cpuUsage") && (
                  <Td dataLabel="CPU usage" modifier="fitContent">
                    {formatMetric(
                      getListVmUtilization(vm, "utilization_cpu_max"),
                    )}
                  </Td>
                )}
                {isColumnVisible("ramUsage") && (
                  <Td dataLabel="RAM usage" modifier="fitContent">
                    {formatMetric(
                      getListVmUtilization(vm, "utilization_mem_max"),
                    )}
                  </Td>
                )}
                {isColumnVisible("diskUsage") && (
                  <Td dataLabel="Disk usage" modifier="fitContent">
                    {formatMetric(getListVmUtilization(vm, "utilization_disk"))}
                  </Td>
                )}
                {isColumnVisible("datacenter") && (
                  <Td dataLabel="Data center">{vm.datacenter || "—"}</Td>
                )}
                {isColumnVisible("cluster") && (
                  <Td dataLabel="Cluster">{vm.cluster || "—"}</Td>
                )}
                {isColumnVisible("diskSize") && (
                  <Td dataLabel="Disk size">
                    {formatDiskSize(vm.diskSize || 0)}
                  </Td>
                )}
                {isColumnVisible("memory") && (
                  <Td dataLabel="Memory size">
                    {formatMemorySize(vm.memory || 0)}
                  </Td>
                )}
                {isColumnVisible("issues") && (
                  <Td dataLabel="Issues" modifier="fitContent">
                    {(vm.issueCount || 0) > 0 &&
                    onVMIssuesClick &&
                    !disableVmNavigation ? (
                      <Button
                        variant="link"
                        isInline
                        onClick={() => onVMIssuesClick(vm.id)}
                      >
                        {vm.issueCount}
                      </Button>
                    ) : (
                      vm.issueCount || 0
                    )}
                  </Td>
                )}
                {isColumnVisible("deepInspection") && (
                  <Td dataLabel="Deep inspection">
                    {renderVmInspectionStatus(
                      vm,
                      onVMClick,
                      cancelingInspectionVmIds,
                    )}
                  </Td>
                )}
                {isColumnVisible("guestOs") && (
                  <Td dataLabel="Guest OS" modifier="truncate">
                    {getVmGuestOs(vm) || "—"}
                  </Td>
                )}
                {!hideToolbarActions && (
                  <Td isActionCell modifier="fitContent">
                    <Dropdown
                      isOpen={openActionMenuId === vm.id}
                      onSelect={(_event, value) => {
                        setOpenActionMenuId(null);
                        if (value === "remove-from-group") {
                          onRemoveFromGroup?.([vm.id]);
                        }
                      }}
                      onOpenChange={(isOpen) =>
                        setOpenActionMenuId(isOpen ? vm.id : null)
                      }
                      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                        <MenuToggle
                          ref={toggleRef}
                          variant="plain"
                          onClick={() =>
                            setOpenActionMenuId(
                              openActionMenuId === vm.id ? null : vm.id,
                            )
                          }
                          isExpanded={openActionMenuId === vm.id}
                        >
                          <EllipsisVIcon />
                        </MenuToggle>
                      )}
                      popperProps={{ position: "right" }}
                    >
                      <DropdownList>
                        {isGroupRowActions && (
                          <DropdownItem
                            key="remove-from-group"
                            value="remove-from-group"
                            isDisabled={!onRemoveFromGroup}
                          >
                            Remove from group
                          </DropdownItem>
                        )}
                        {(() => {
                          const vmState = vm.inspectionStatus?.state;
                          const rowInspectionEnabled =
                            !selectionContextLoadFailed &&
                            getDeepInspectionEnablementForVmAction(
                              vm.id,
                              selectedVMs,
                              inspectionVms,
                            ).enabled;
                          if (vmState === "running" || vmState === "pending") {
                            const isCanceling = cancelingInspectionVmIds?.has(
                              vm.id,
                            );
                            return (
                              <DropdownItem
                                key="cancel-vm-inspection"
                                isDisabled={isCanceling}
                                onClick={() =>
                                  openCancelInspectionConfirm(vm.id)
                                }
                              >
                                Cancel deep inspection
                              </DropdownItem>
                            );
                          }
                          if (
                            vmState === "completed" ||
                            vmState === "error" ||
                            vmState === "canceled"
                          ) {
                            return (
                              <DropdownItem
                                key="rerun-inspection"
                                isDisabled={!rowInspectionEnabled}
                                onClick={() => onRunDeepInspection?.(vm.id)}
                              >
                                Re-run deep inspection
                              </DropdownItem>
                            );
                          }
                          return (
                            <DropdownItem
                              key="inspect"
                              isDisabled={!rowInspectionEnabled}
                              onClick={() => onRunDeepInspection?.(vm.id)}
                            >
                              Run deep inspection
                            </DropdownItem>
                          );
                        })()}
                        {getMigrationExcluded(vm) ? (
                          <DropdownItem
                            key="include-in-reports"
                            onClick={() => onIncludeInReports?.([vm.id])}
                          >
                            Include in reports
                          </DropdownItem>
                        ) : (
                          <DropdownItem
                            key="exclude-from-reports"
                            onClick={() => onExcludeFromReports?.([vm.id])}
                          >
                            Exclude from reports
                          </DropdownItem>
                        )}
                        <DropdownItem
                          key="edit-labels"
                          onClick={() => onEditLabels?.([vm.id])}
                        >
                          Edit labels
                        </DropdownItem>
                        {!isGroupRowActions && onAddToGroup && (
                          <DropdownItem
                            key="add-to-group"
                            value="add-to-group"
                            onClick={() => {
                              setOpenActionMenuId(null);
                              onAddToGroup([vm.id]);
                            }}
                          >
                            Add to group
                          </DropdownItem>
                        )}
                        <DropdownItem
                          key="details"
                          onClick={() => onVMClick?.(vm.id)}
                        >
                          View details
                        </DropdownItem>
                      </DropdownList>
                    </Dropdown>
                  </Td>
                )}
              </Tr>
            );
          })
        )}
      </Tbody>
    </Table>
  );
};

VMTableGrid.displayName = "VMTableGrid";
