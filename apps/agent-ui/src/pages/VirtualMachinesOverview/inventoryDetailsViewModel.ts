import type {
  CollectedInventory,
  Inventory,
  UpdateInventory,
} from "@openshift-migration-advisor/agent-sdk";
import type { InventoryDetailsPanelProps } from "@openshift-migration-advisor/shared-components";
import type { ClusterViewModel } from "./clusterView";
import { getInventoryVcenterMetadata } from "./inventoryParsing";

export type InventoryDetailsPanelViewModel = {
  key: string;
  props: InventoryDetailsPanelProps;
};

export type NetworkingInventoryViewModel = {
  key: string;
  networks: InventoryDetailsPanelProps["infra"]["networks"];
  scopeLabel: string;
};

function inventoryScopeLabel(clusterView: ClusterViewModel): string {
  return clusterView.selectionId === "all"
    ? "Entire environment"
    : clusterView.selectionLabel;
}

export function buildInventoryDetailsPanelModel(
  clusterView: ClusterViewModel,
  inventory:
    | Inventory
    | UpdateInventory
    | CollectedInventory
    | null
    | undefined,
  selectedVcenterId?: string,
): InventoryDetailsPanelViewModel | null {
  if (!clusterView.viewInfra) {
    return null;
  }

  const { vcenterId, vcenterVersion } = getInventoryVcenterMetadata(
    inventory,
    selectedVcenterId,
  );

  return {
    key: `inventory-details-panel-${clusterView.selectionId}`,
    props: {
      infra: clusterView.viewInfra,
      clusters: clusterView.viewClusters,
      isAggregateView: clusterView.isAggregateView,
      clusterFound: clusterView.clusterFound,
      vcenterId,
      vcenterVersion,
    },
  };
}

export function buildNetworkingInventoryModel(
  clusterView: ClusterViewModel,
): NetworkingInventoryViewModel | null {
  if (!clusterView.viewInfra) {
    return null;
  }

  return {
    key: `inventory-networking-${clusterView.selectionId}`,
    networks: clusterView.viewInfra.networks,
    scopeLabel: inventoryScopeLabel(clusterView),
  };
}
