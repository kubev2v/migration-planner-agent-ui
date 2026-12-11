import type {
  ApplicationOverview,
  CreateGroupRequest,
  Group,
  GroupListResponse,
  GroupResponse,
  VirtualMachineListResponse,
} from "@openshift-migration-advisor/agent-sdk";
import { combineFilterExpressions } from "../../pages/Groups/utils/groupFilters";
import { fetchAllGroupsPages } from "../../pages/Groups/utils/groupList";
import {
  type ApplianceOverview,
  listAllGroupAppliances,
} from "../../pages/VirtualMachinesOverview/components/ApplicationsTab/appliancesApi";
import { agentApiSlice } from "./agentApiSlice";
import { groupChangeTags } from "./groupTags";

interface GetGroupArg {
  groupId: string;
}

interface ListGroupsArg {
  /** Case-insensitive substring match on the group name. */
  byName?: string;
  page: number;
  pageSize: number;
}

interface CreateGroupArg {
  createGroupRequest: CreateGroupRequest;
}

interface ChangeGroupMembershipArg {
  groupId: string;
  /** New membership filter expression for the group. */
  filter: string;
}

interface GetGroupVMsArg {
  groupId: string;
  /** Group membership filter (from `group.filter`). */
  groupFilter?: string;
  /** User-applied table filters, already compiled to a `by` expression. */
  byExpression?: string;
  sort?: string[];
  page: number;
  pageSize: number;
}

interface UpdateGroupNameArg {
  groupId: string;
  name: string;
}

/**
 * Group + group-scoped VM/application endpoints. The header count (inventory +
 * total), the table count (VM list total) and the applications list are
 * separate queries invalidated by the same tags, so a membership change
 * refetches them together — they cannot diverge.
 */
export const groupsEndpoints = agentApiSlice.injectEndpoints({
  endpoints: (build) => ({
    // The groups list. `Group:LIST` is invalidated by every group create,
    // delete, rename and membership change, so the list can never go stale.
    listGroups: build.query<GroupListResponse, ListGroupsArg>({
      query:
        ({ byName, page, pageSize }) =>
        (sdk) =>
          sdk.listLatestGroups({ byName, page, pageSize }),
      providesTags: (result) => [
        { type: "Group", id: "LIST" },
        ...(result?.groups ?? []).map((group) => ({
          type: "Group" as const,
          id: group.id,
        })),
      ],
    }),

    // All groups across every page as one cache entry. Reuses the SDK paging
    // loop; RTK Query supplies the caching + in-flight dedup the old hand-rolled
    // cache did. Provides `Group:LIST`, so every group create/delete/rename/
    // membership mutation already invalidates it — no extra wiring needed.
    getAllGroups: build.query<Group[], { byName?: string } | undefined>({
      query: (arg) => (sdk) =>
        fetchAllGroupsPages(sdk, { byName: arg?.byName }),
      providesTags: (result) => [
        { type: "Group", id: "LIST" },
        ...(result ?? []).map((group) => ({
          type: "Group" as const,
          id: group.id,
        })),
      ],
    }),

    // Header source: GroupResponse carries `inventory`, `total` and `group`.
    getGroup: build.query<GroupResponse, GetGroupArg>({
      query:
        ({ groupId }) =>
        (sdk) =>
          sdk.getLatestGroup({ groupId, page: 1, pageSize: 1 }),
      providesTags: (_result, _error, { groupId }) => [
        { type: "Group", id: groupId },
        { type: "GroupInventory", id: groupId },
      ],
    }),

    // Table source: paginated VM list scoped to the group's filter.
    getGroupVMs: build.query<VirtualMachineListResponse, GetGroupVMsArg>({
      query:
        ({ groupFilter, byExpression, sort, page, pageSize }) =>
        (sdk) =>
          sdk.listLatestVirtualMachines({
            byExpression: combineFilterExpressions(groupFilter, byExpression),
            sort: sort && sort.length > 0 ? sort : undefined,
            page,
            pageSize,
          }),
      providesTags: (_result, _error, { groupId }) => [
        { type: "GroupVms", id: groupId },
      ],
    }),

    // Applications detected on this group's VMs only (GET /groups/:id/applications).
    // `Applications` refreshes the list when a new report completes; `Group:id`
    // re-scopes it when membership of this group changes.
    getGroupApplications: build.query<ApplicationOverview[], GetGroupArg>({
      query:
        ({ groupId }) =>
        async (sdk) => {
          const response = await sdk.listGroupApplications({ groupId });
          return response.applications ?? [];
        },
      providesTags: (_result, _error, { groupId }) => [
        "Applications",
        { type: "Group", id: groupId },
      ],
    }),

    getGroupAppliances: build.query<ApplianceOverview[], GetGroupArg>({
      query:
        ({ groupId }) =>
        async (sdk) =>
          listAllGroupAppliances(sdk, groupId),
      providesTags: (_result, _error, { groupId }) => [
        "Appliances",
        { type: "Group", id: groupId },
      ],
    }),

    createGroup: build.mutation<Group, CreateGroupArg>({
      query:
        ({ createGroupRequest }) =>
        (sdk) =>
          sdk.createLatestGroup({ createGroupRequest }),
      invalidatesTags: [{ type: "Group", id: "LIST" }],
    }),

    updateGroupName: build.mutation<Group, UpdateGroupNameArg>({
      query:
        ({ groupId, name }) =>
        (sdk) =>
          sdk.updateLatestGroup({
            groupId,
            updateGroupRequest: { name },
          }),
      invalidatesTags: (_result, _error, { groupId }) => [
        { type: "Group", id: "LIST" },
        { type: "Group", id: groupId },
      ],
    }),

    // Add/remove VMs by rewriting the group's membership filter. Invalidates the
    // list plus the specific group's detail tags so an open GroupDetailPage
    // (header count + VM table) refetches together and cannot diverge.
    changeGroupMembership: build.mutation<Group, ChangeGroupMembershipArg>({
      query:
        ({ groupId, filter }) =>
        (sdk) =>
          sdk.updateLatestGroup({
            groupId,
            updateGroupRequest: { filter },
          }),
      invalidatesTags: (_result, _error, { groupId }) => [
        { type: "Group", id: "LIST" },
        ...groupChangeTags(groupId),
      ],
    }),

    deleteGroup: build.mutation<void, { groupId: string }>({
      query:
        ({ groupId }) =>
        async (sdk) => {
          await sdk.deleteLatestGroup({ groupId });
        },
      invalidatesTags: (_result, _error, { groupId }) => [
        { type: "Group", id: "LIST" },
        { type: "Group", id: groupId },
      ],
    }),
  }),
});

export const {
  useListGroupsQuery,
  useGetAllGroupsQuery,
  useGetGroupQuery,
  useGetGroupVMsQuery,
  useGetGroupApplicationsQuery,
  useGetGroupAppliancesQuery,
  useCreateGroupMutation,
  useUpdateGroupNameMutation,
  useChangeGroupMembershipMutation,
  useDeleteGroupMutation,
} = groupsEndpoints;
