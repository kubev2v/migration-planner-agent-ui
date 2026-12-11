import { Button, Label, LabelGroup, Spinner } from "@patternfly/react-core";
import { Table, Tbody, Td, Th, Thead, Tr } from "@patternfly/react-table";
import type React from "react";
import { useMemo } from "react";
import type { DefaultApiInterface } from "../../../../api/agentApi";
import { useGetApplicationDrawerVmsQuery } from "../../../../store/api/vmsEndpoints";
import { GroupsList } from "../../../Groups/components/GroupsList";
import type { VirtualMachineWithGroupItems } from "../../../Groups/utils/vmGroupMembership";
import { getVmTags } from "../../virtualMachineParsing";
import type { ApplianceOverview, ApplianceVm } from "./appliancesApi";
import { getApplianceConfidenceDisplay } from "./applicationDisplay";

interface ApplianceDetectedVmsExpandPanelProps {
  appliance: ApplianceOverview;
  agentApi?: DefaultApiInterface;
  vmScopeExpression?: string;
  onNavigateToVm?: (vmId: string) => void;
}

function stubVmRow(vm: ApplianceVm): VirtualMachineWithGroupItems {
  return {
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
    groupItems: [],
  };
}

function getVmConfidenceDisplay(
  vm: ApplianceVm,
  appliance: ApplianceOverview,
): string {
  const percent = vm.confidence ?? appliance.confidence;
  return getApplianceConfidenceDisplay({ confidence: percent });
}

function getMatchingRulesDisplay(vm: ApplianceVm): string {
  if (vm.matchedRuleCount === undefined) {
    return "—";
  }
  return String(vm.matchedRuleCount);
}

export const ApplianceDetectedVmsExpandPanel: React.FC<
  ApplianceDetectedVmsExpandPanelProps
> = ({ appliance, agentApi, vmScopeExpression, onNavigateToVm }) => {
  const detectionVmById = useMemo(
    () => new Map(appliance.vms.map((vm) => [vm.id, vm])),
    [appliance.vms],
  );

  const applianceVmIds = useMemo(
    () => appliance.vms.map((vm) => vm.id),
    [appliance.vms],
  );
  const { data: enrichedVms, isFetching } = useGetApplicationDrawerVmsQuery(
    {
      applicationName: appliance.name,
      scopeExpression: vmScopeExpression,
      matchKind: "appliance",
      applianceVmIds,
    },
    { skip: !agentApi },
  );

  const rows = useMemo(() => {
    if (!agentApi) {
      return appliance.vms.map(stubVmRow);
    }
    if (!enrichedVms) {
      return [];
    }
    const allowedIds = new Set(appliance.vms.map((vm) => vm.id));
    const matched = enrichedVms.filter((vm) => allowedIds.has(vm.id));
    return matched.length > 0 ? matched : appliance.vms.map(stubVmRow);
  }, [agentApi, appliance.vms, enrichedVms]);

  if (agentApi && isFetching && rows.length === 0) {
    return <Spinner size="md" aria-label="Loading virtual machine details" />;
  }

  return (
    <Table
      aria-label={`Virtual machines for ${appliance.name}`}
      variant="compact"
    >
      <Thead>
        <Tr>
          <Th>Virtual machine name</Th>
          <Th>Confidence</Th>
          <Th>Matching rules</Th>
          <Th>Labels</Th>
          <Th>Groups</Th>
        </Tr>
      </Thead>
      <Tbody>
        {rows.map((vm) => {
          const detectionVm = detectionVmById.get(vm.id);
          return (
            <Tr key={vm.id}>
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
              <Td dataLabel="Confidence">
                {detectionVm
                  ? getVmConfidenceDisplay(detectionVm, appliance)
                  : getApplianceConfidenceDisplay(appliance)}
              </Td>
              <Td dataLabel="Matching rules">
                {detectionVm ? getMatchingRulesDisplay(detectionVm) : "—"}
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
          );
        })}
      </Tbody>
    </Table>
  );
};

ApplianceDetectedVmsExpandPanel.displayName = "ApplianceDetectedVmsExpandPanel";
