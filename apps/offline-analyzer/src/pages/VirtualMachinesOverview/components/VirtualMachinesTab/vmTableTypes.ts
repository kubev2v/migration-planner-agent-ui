import type { VirtualMachine } from "@openshift-migration-advisor/offline-analyzer-sdk";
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
  guestOs: string[];
}

export interface VMTableProps {
  vms: VirtualMachine[];
  loading: boolean;
  initialFilters?: VMFilters;
  onVMClick?: (vmId: string) => void;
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
  onExcludeFromReports?: (vmIds: string[]) => Promise<void>;
  onIncludeInReports?: (vmIds: string[]) => Promise<void>;
  onAddLabels?: (vmIds: string[]) => void;
  onCreateGroup?: (vmIds: string[]) => void;
  onAddToGroup?: (vmIds: string[]) => void;
  canRemoveFromGroup?: boolean;
  onRemoveFromGroup?: (vmIds: string[]) => void;
  onEditLabels?: (vmIds: string[]) => void;
  onManageLabels?: () => void;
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
