import type {
  BatchUpdateExclusionRequest,
  DeleteLabelGloballyResponse,
  RightsizingClusterUtilization,
  UpdateLabelVMsRequest,
  VirtualMachineDetail,
  VirtualMachineListResponse,
  VirtualMachineUpdateRequest,
  VMLabelsResponse,
  VmUtilizationDetails,
} from "@openshift-migration-advisor/agent-sdk";
import { getAgentApiBasePath } from "../../api/agentApiConfig";
import { getLatestCollectionId } from "../../api/collectionApi";
import type { VirtualMachineWithGroupItems } from "../../pages/Groups/utils/vmGroupMembership";
import { fetchApplianceDrawerVms } from "../../pages/VirtualMachinesOverview/components/ApplicationsTab/applianceDrawerVms";
import {
  type ApplianceOverview,
  type ApplianceUnmatchedVmsResult,
  fetchVmRuleEvidences,
  filterAppliancesByVmIds,
  filterUnmatchedVmsByIds,
  listAllCollectionAppliances,
  listCollectionUnmatchedVms,
  listGroupUnmatchedVms,
  type VmRuleEvidenceResponse,
} from "../../pages/VirtualMachinesOverview/components/ApplicationsTab/appliancesApi";
import { fetchApplicationDrawerVms } from "../../pages/VirtualMachinesOverview/components/ApplicationsTab/applicationDrawerVms";
import type { ApplicationOverview } from "../../pages/VirtualMachinesOverview/components/ApplicationsTab/applicationsApi";
import { fetchVmTableFilterOptions } from "../../pages/VirtualMachinesOverview/components/VirtualMachinesTab/vmFilterOptions";
import { shouldScopeUnmatchedVmsToVmList } from "../../pages/VirtualMachinesOverview/components/VirtualMachinesTab/vmFilters";
import { fetchAllMatchingVms } from "../../pages/VirtualMachinesOverview/components/VirtualMachinesTab/vmSelection";
import type { VMTableFilterOptions } from "../../pages/VirtualMachinesOverview/components/VirtualMachinesTab/vmTableTypes";
import {
  adjustInventoryForMigrationExcludedChange,
  fetchReportInventoryFromApi,
  type MigrationExcludedInventoryChange,
  type ReportInventoryResult,
} from "../../pages/VirtualMachinesOverview/inventoryParsing";
import { listLatestVirtualMachinesWithMetadata } from "../../pages/VirtualMachinesOverview/virtualMachineParsing";
import { agentApiSlice } from "./agentApiSlice";
import { groupChangeTags } from "./groupTags";

interface GetVMsArg {
  byExpression?: string;
  sort?: string[];
  page: number;
  pageSize: number;
}

/** vCenter scope for assessment inventory (`GET /assessments/.../vcenters/{vid}`). */
export interface GetInventoryArg {
  /** `"all"` = merged inventory from `GET /assessments/{id}`; otherwise a vCenter UUID. */
  selectedVcenterId: string;
}

interface GetApplicationDrawerVmsArg {
  applicationName: string;
  /** Optional VM membership filter (e.g. a group's `filter`). Omitted in the fleet view. */
  scopeExpression?: string;
  /** When `appliance`, match VMs by vApp product name instead of detected application. */
  matchKind?: "application" | "appliance";
  /** When set for appliances, resolve VMs by id instead of vApp product name. */
  applianceVmIds?: string[];
}

interface GetApplianceUnmatchedArg {
  scopeExpression?: string;
  groupId?: string;
}

/** A single VM's detail record with its (optional) rightsizing utilization. */
export interface VirtualMachineDetailWithUtilization
  extends VirtualMachineDetail {
  utilization?: VmUtilizationDetails;
}

interface SetVMExclusionArg {
  vmIds: string[];
  migrationExcluded: boolean;
  /** Pre-change VM records, used to optimistically adjust inventory counts. */
  affectedVms: MigrationExcludedInventoryChange["affectedVms"];
  /** When set, the change happened inside a group detail page; also refetch it. */
  groupId?: string;
}

interface UpdateVirtualMachineArg {
  vmId: string;
  virtualMachineUpdateRequest: VirtualMachineUpdateRequest;
  groupId?: string;
}

interface UpdateVMLabelsArg {
  label: string;
  add?: string[];
  remove?: string[];
  groupId?: string;
}

interface DeleteLabelGloballyArg {
  label: string;
  groupId?: string;
}

/**
 * VM overview endpoints. The VM table (`getVMs`), the assessment inventory
 * (`getInventory`), the filter dropdowns (`getVMFilterOptions`), the label set
 * (`getVMLabels`) and the applications list (`getApplications`) are separate
 * cache entries invalidated by the same tags, so an exclusion or label change
 * refetches every dependent value together — counts cannot diverge.
 */
export const vmsEndpoints = agentApiSlice.injectEndpoints({
  endpoints: (build) => ({
    // Table source: paginated VM list for the current filter/sort/page.
    getVMs: build.query<VirtualMachineListResponse, GetVMsArg>({
      query:
        ({ byExpression, sort, page, pageSize }) =>
        (sdk) =>
          listLatestVirtualMachinesWithMetadata(sdk, {
            byExpression,
            sort: sort && sort.length > 0 ? sort : undefined,
            page,
            pageSize,
          }),
      providesTags: (result) => [
        { type: "Vms", id: "LIST" },
        ...(result?.virtualMachines ?? []).map((vm) => ({
          type: "Vms" as const,
          id: vm.id,
        })),
      ],
    }),

    // Header/dashboard source: assessment API when present (`/assessments`, multi-vCenter),
    // else `GET /inventory` (agent). Keyed by vCenter selection.
    getInventory: build.query<ReportInventoryResult, GetInventoryArg>({
      query:
        ({ selectedVcenterId }) =>
        (sdk) =>
          fetchReportInventoryFromApi(
            getAgentApiBasePath(sdk),
            selectedVcenterId === "all" ? undefined : selectedVcenterId,
          ),
      providesTags: ["Inventory"],
    }),

    // Filter dropdown values (clusters, datacenters, labels, groups, …). Only
    // label and group changes alter these option lists, so it does NOT share
    // `Vms:LIST` — that keeps inspection polling from refetching it every tick.
    getVMFilterOptions: build.query<VMTableFilterOptions, void>({
      query: () => (sdk) => fetchVmTableFilterOptions(sdk),
      providesTags: ["VmLabels", { type: "Group", id: "LIST" }],
    }),

    getVMLabels: build.query<string[], void>({
      query: () => async (sdk) => {
        const response: VMLabelsResponse = await sdk.getLatestVMLabels();
        return response.labels ?? [];
      },
      providesTags: ["VmLabels"],
    }),

    // Single VM detail (general/compute/network/storage/issues) plus its
    // rightsizing utilization. Utilization is optional: a VM detail still
    // renders when the metrics endpoint has no data, so it is fetched
    // best-effort and swallowed on failure.
    getVMDetail: build.query<VirtualMachineDetailWithUtilization, string>({
      query: (vmId) => async (sdk) => {
        const vmData = await sdk.getLatestVirtualMachine({ vmId });
        let utilization: VmUtilizationDetails | undefined;
        try {
          utilization = await sdk.getLatestVMUtilization({ vmId });
        } catch (err) {
          console.warn("Error fetching VM utilization:", err);
        }
        return { ...vmData, utilization };
      },
      providesTags: (_result, _error, vmId) => [{ type: "Vms", id: vmId }],
    }),

    // Per-cluster usage statistics for the latest collection. Keyed by
    // clusterId; consumers skip the query when no specific cluster is selected.
    getClusterUtilization: build.query<
      RightsizingClusterUtilization | null,
      string
    >({
      query: (clusterId) => async (sdk) => {
        const collectionId = await getLatestCollectionId(sdk);
        if (!collectionId) {
          return null;
        }
        const response = await sdk.getClusterUtilization({
          id: collectionId,
          clusterId,
        });
        return response.cluster;
      },
      providesTags: ["Inventory"],
    }),

    // Applications detected in the latest collection. Group-scoped lists use
    // `getGroupApplications` instead of client-side filtering. `Applications`
    // is invalidated when a new report completes so the list reflects the new
    // collection.
    getApplications: build.query<ApplicationOverview[], void>({
      query: () => async (sdk) => {
        const collectionId = await getLatestCollectionId(sdk);
        if (!collectionId) {
          return [];
        }
        const response = await sdk.listApplications({ id: collectionId });
        return response.applications ?? [];
      },
      providesTags: ["Applications"],
    }),

    getAppliances: build.query<ApplianceOverview[], string | undefined>({
      query: (scopeExpression) => async (sdk) => {
        const collectionId = await getLatestCollectionId(sdk);
        if (!collectionId) {
          return [];
        }
        let appliances = await listAllCollectionAppliances(sdk, collectionId);
        const trimmedScope = scopeExpression?.trim();
        if (trimmedScope) {
          const scopedVms = await fetchAllMatchingVms(sdk, {
            byExpression: trimmedScope,
          });
          appliances = filterAppliancesByVmIds(
            appliances,
            new Set(scopedVms.map((vm) => vm.id)),
          );
        }
        return appliances;
      },
      providesTags: ["Appliances"],
    }),

    getApplianceUnmatchedVms: build.query<
      ApplianceUnmatchedVmsResult,
      GetApplianceUnmatchedArg | undefined
    >({
      query: (arg) => async (sdk) => {
        const scopeExpression = arg?.scopeExpression;
        const groupId = arg?.groupId;
        if (groupId) {
          return listGroupUnmatchedVms(sdk, groupId);
        }
        const collectionId = await getLatestCollectionId(sdk);
        if (!collectionId) {
          return { unmatchedVmCount: 0, unmatchedVms: [] };
        }
        const result = await listCollectionUnmatchedVms(sdk, collectionId);
        const trimmedScope = scopeExpression?.trim();
        if (!shouldScopeUnmatchedVmsToVmList(trimmedScope)) {
          return result;
        }
        const scopedVms = await fetchAllMatchingVms(sdk, {
          byExpression: trimmedScope,
        });
        const scopedIds = new Set(scopedVms.map((vm) => vm.id));
        const unmatchedVms = filterUnmatchedVmsByIds(
          result.unmatchedVms,
          scopedIds,
        );
        return {
          unmatchedVmCount: unmatchedVms.length,
          unmatchedVms,
        };
      },
      providesTags: ["Appliances"],
    }),

    getVmRuleEvidences: build.query<VmRuleEvidenceResponse, string>({
      query: (vmId) => async (sdk) => {
        const collectionId = await getLatestCollectionId(sdk);
        if (!collectionId) {
          throw new Error(
            "No collection is available for appliance detection.",
          );
        }
        return fetchVmRuleEvidences(sdk, collectionId, vmId);
      },
      providesTags: ["Appliances"],
    }),

    // VMs running a given application, enriched with each VM's group membership,
    // for the applications drawer. Depends on the VM list, the label set and
    // group membership, so it provides all three LIST tags — a label or group
    // change refetches it automatically, no remount required.
    getApplicationDrawerVms: build.query<
      VirtualMachineWithGroupItems[],
      GetApplicationDrawerVmsArg
    >({
      query:
        ({
          applicationName,
          scopeExpression,
          matchKind = "application",
          applianceVmIds,
        }) =>
        (sdk) =>
          matchKind === "appliance"
            ? fetchApplianceDrawerVms(
                sdk,
                applicationName,
                scopeExpression,
                applianceVmIds,
              )
            : fetchApplicationDrawerVms(sdk, applicationName, scopeExpression),
      providesTags: [
        { type: "Vms", id: "LIST" },
        "VmLabels",
        { type: "Group", id: "LIST" },
      ],
    }),

    // Bulk exclude/include from reports. Invalidates the VM list and inventory
    // (plus the group's tags when scoped) so table and counts refetch together.
    setVMExclusion: build.mutation<void, SetVMExclusionArg>({
      query:
        ({ vmIds, migrationExcluded }) =>
        async (sdk) => {
          await sdk.batchUpdateLatestVMExclusion({
            batchUpdateExclusionRequest: {
              vmIds,
              migrationExcluded,
            } satisfies BatchUpdateExclusionRequest,
          });
        },
      // Optimistically adjust the fleet inventory totals so the assessment
      // report reflects the change instantly; the invalidation below then
      // refetches the authoritative value. Group-scoped inventory comes from
      // getGroup, so it is refreshed by tag invalidation only.
      onQueryStarted: async (
        { vmIds, migrationExcluded, affectedVms, groupId },
        { dispatch, queryFulfilled },
      ) => {
        if (groupId) {
          return;
        }
        const patch = dispatch(
          vmsEndpoints.util.updateQueryData(
            "getInventory",
            { selectedVcenterId: "all" },
            (draft) => {
              if (!draft?.inventory) {
                return draft;
              }
              return {
                ...draft,
                inventory: adjustInventoryForMigrationExcludedChange(
                  draft.inventory,
                  vmIds,
                  migrationExcluded,
                  affectedVms,
                ),
              };
            },
          ),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
      invalidatesTags: (_result, _error, { groupId }) => [
        { type: "Vms", id: "LIST" },
        "Inventory",
        ...groupChangeTags(groupId),
      ],
    }),

    // Single-VM update (e.g. exclusion toggle for one row).
    updateVirtualMachine: build.mutation<void, UpdateVirtualMachineArg>({
      query:
        ({ vmId, virtualMachineUpdateRequest }) =>
        async (sdk) => {
          await sdk.updateLatestVirtualMachine({
            vmId,
            virtualMachineUpdateRequest,
          });
        },
      invalidatesTags: (_result, _error, { groupId }) => [
        { type: "Vms", id: "LIST" },
        "Inventory",
        ...groupChangeTags(groupId),
      ],
    }),

    // Add/remove a label on a set of VMs.
    updateVMLabels: build.mutation<void, UpdateVMLabelsArg>({
      query:
        ({ label, add, remove }) =>
        async (sdk) => {
          await sdk.updateLatestLabelVMs({
            label,
            updateLabelVMsRequest: {
              add,
              remove,
            } satisfies UpdateLabelVMsRequest,
          });
        },
      invalidatesTags: (_result, _error, { groupId }) => [
        "VmLabels",
        { type: "Vms", id: "LIST" },
        ...groupChangeTags(groupId),
      ],
    }),

    // Delete a label everywhere it is applied.
    deleteLabelGlobally: build.mutation<
      DeleteLabelGloballyResponse,
      DeleteLabelGloballyArg
    >({
      query:
        ({ label }) =>
        (sdk) =>
          sdk.deleteLatestLabelGlobally({ label }),
      invalidatesTags: (_result, _error, { groupId }) => [
        "VmLabels",
        { type: "Vms", id: "LIST" },
        ...groupChangeTags(groupId),
      ],
    }),
  }),
});

export const {
  useGetVMsQuery,
  useGetInventoryQuery,
  useGetVMFilterOptionsQuery,
  useGetVMLabelsQuery,
  useGetVMDetailQuery,
  useGetClusterUtilizationQuery,
  useGetApplicationsQuery,
  useGetAppliancesQuery,
  useGetApplianceUnmatchedVmsQuery,
  useLazyGetApplianceUnmatchedVmsQuery,
  useGetVmRuleEvidencesQuery,
  useGetApplicationDrawerVmsQuery,
  useSetVMExclusionMutation,
  useUpdateVirtualMachineMutation,
  useUpdateVMLabelsMutation,
  useDeleteLabelGloballyMutation,
} = vmsEndpoints;
