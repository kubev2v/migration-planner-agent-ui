import type { VirtualMachine } from "@openshift-migration-advisor/agent-sdk";
import type { ThProps } from "@patternfly/react-table";
import type { VMFilters } from "./vmFilters";
import type { ColumnKey, VMTableVariant } from "./vmTableShared";

export interface VMTableFilterOptions {
  clusters: string[];
  datacenters: string[];
  concernLabels: string[];
  concernCategories: string[];
  vmLabels: string[];
  vsphereTags: string[];
  groups: string[];
  applications: string[];
  guestOs: string[];
  /** Distinct guest OS values from VM configuration (appliance rules `guest_id`). */
  osConfigs: string[];
  /** Distinct guest OS values from VMware Tools (appliance rules `os_tools`). */
  osTools: string[];
}

export interface VMTableProps {
  vms: VirtualMachine[];
  loading: boolean;
  initialFilters?: VMFilters;
  onVMClick?: (vmId: string) => void;
  onVMApplicationsClick?: (vmId: string) => void;
  onVMIssuesClick?: (vmId: string) => void;
  totalVMs?: number;
  currentPage?: number;
  pageSize?: number;
  onFiltersChange?: (filters: VMFilters) => void;
  onPageChange?: (page: number, pageSize: number) => void;
  onSortChange?: (sortFields: string[]) => void;
  availableFilterOptions?: VMTableFilterOptions;
  selectedVMs?: Set<string>;
  onSelectionChange?: (selected: Set<string>) => void;
  onFetchAllVmIds?: (filters: VMFilters) => Promise<string[]>;
  onRunDeepInspection?: (includeVmId?: string) => void;
  onExcludeFromReports?: (vmIds: string[]) => Promise<void>;
  onIncludeInReports?: (vmIds: string[]) => Promise<void>;
  onAddLabels?: (vmIds: string[]) => void;
  onEditLabels?: (vmIds: string[]) => void;
  onManageLabels?: () => void;
  onCreateGroup?: (vmIds: string[]) => void;
  onAddToGroup?: (vmIds: string[]) => void;
  onRemoveFromGroup?: (vmIds: string[]) => void;
  inspectionActive?: boolean;
  /** VM records for selected rows, including off-page selections when available. */
  inspectionContextVms?: VirtualMachine[];
  selectionContextLoadFailed?: boolean;
  cancelingInspectionVmIds?: Set<string>;
  onCancelInspection?: (vmId: string) => Promise<void>;
  onResetInspection?: () => void;
  variant?: VMTableVariant;
}

export type VMTableColumnDef = {
  key: ColumnKey;
  label: string;
  sortable: boolean;
};

export type UseVMTableLogicParams = Pick<
  VMTableProps,
  | "vms"
  | "initialFilters"
  | "totalVMs"
  | "currentPage"
  | "pageSize"
  | "onFiltersChange"
  | "onPageChange"
  | "onSortChange"
  | "availableFilterOptions"
  | "selectedVMs"
  | "onSelectionChange"
  | "onFetchAllVmIds"
  | "variant"
>;

export type VMTableLogic = ReturnType<
  typeof import("./useVMTableLogic").useVMTableLogic
>;

export type GetSortParams = (
  columnKey: ColumnKey,
  columnIndex: number,
) => ThProps["sort"];
