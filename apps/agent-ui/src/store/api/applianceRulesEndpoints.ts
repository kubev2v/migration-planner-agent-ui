import {
  type ApplianceRule,
  type ApplianceRuleRequest,
  createApplianceRule,
  deleteApplianceRule,
  listApplianceRules,
  patchApplianceRuleActive,
  updateApplianceRule,
} from "../../pages/VirtualMachinesOverview/components/ApplicationsTab/applianceRulesApi";
import { agentApiSlice } from "./agentApiSlice";

interface ApplianceRuleMutationArg {
  request: ApplianceRuleRequest;
  ruleId?: string;
}

interface DeleteApplianceRuleArg {
  ruleId: string;
}

interface PatchApplianceRuleActiveArg {
  ruleId: string;
  active: boolean;
}

export const applianceRulesEndpoints = agentApiSlice.injectEndpoints({
  endpoints: (build) => ({
    getApplianceRules: build.query<ApplianceRule[], void>({
      query: () => (sdk) => listApplianceRules(sdk),
      providesTags: ["ApplianceRules"],
    }),

    saveApplianceRule: build.mutation<ApplianceRule, ApplianceRuleMutationArg>({
      query:
        ({ request, ruleId }) =>
        (sdk) =>
          ruleId
            ? updateApplianceRule(sdk, ruleId, request)
            : createApplianceRule(sdk, request),
      invalidatesTags: ["ApplianceRules", "Appliances"],
    }),

    deleteApplianceRule: build.mutation<void, DeleteApplianceRuleArg>({
      query:
        ({ ruleId }) =>
        (sdk) =>
          deleteApplianceRule(sdk, ruleId),
      invalidatesTags: ["ApplianceRules", "Appliances"],
    }),

    setApplianceRuleActive: build.mutation<
      ApplianceRule,
      PatchApplianceRuleActiveArg
    >({
      query:
        ({ ruleId, active }) =>
        (sdk) =>
          patchApplianceRuleActive(sdk, ruleId, active),
      invalidatesTags: ["ApplianceRules", "Appliances"],
    }),
  }),
});

export const {
  useGetApplianceRulesQuery,
  useSaveApplianceRuleMutation,
  useDeleteApplianceRuleMutation,
  useSetApplianceRuleActiveMutation,
} = applianceRulesEndpoints;
