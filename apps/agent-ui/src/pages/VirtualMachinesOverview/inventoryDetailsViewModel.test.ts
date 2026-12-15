import type { Infra, VMs } from "@openshift-migration-advisor/agent-sdk";
import { describe, expect, it } from "vitest";
import { buildClusterViewModel } from "./clusterView";
import {
  buildInventoryDetailsPanelModel,
  buildNetworkingInventoryModel,
} from "./inventoryDetailsViewModel";

const emptyResourceBreakdown = {
  total: 0,
  totalForMigratable: 0,
  totalForMigratableWithWarnings: 0,
  totalForNotMigratable: 0,
} as const;

const infra: Infra = {
  totalHosts: 1,
  hostPowerStates: {},
  networks: [{ name: "VM Network", type: "standard" }],
  datastores: [],
};

const vms = (total: number): VMs => ({
  total,
  totalMigratable: total,
  cpuCores: emptyResourceBreakdown,
  ramGB: emptyResourceBreakdown,
  diskGB: emptyResourceBreakdown,
  diskCount: emptyResourceBreakdown,
  powerStates: {},
  notMigratableReasons: [],
  migrationWarnings: [],
});

const clusters = {
  prod: { infra, vms: vms(4) },
  dev: { infra, vms: vms(2) },
};

describe("buildInventoryDetailsPanelModel", () => {
  it("returns panel props and key including vCenter metadata", () => {
    const clusterView = buildClusterViewModel({
      infra,
      vms: vms(7),
      clusters,
      selectedClusterId: "all",
    });

    expect(
      buildInventoryDetailsPanelModel(clusterView, {
        vcenter_id: "vc-1",
        vcenter_version: "8.0.3.0",
        clusters: {},
      }),
    ).toEqual({
      key: "inventory-details-panel-all",
      props: {
        infra,
        clusters,
        isAggregateView: true,
        clusterFound: true,
        vcenterId: "vc-1",
        vcenterVersion: "8.0.3.0",
      },
    });
  });

  it("prefers the selected vCenter id over inventory vcenter_id", () => {
    const clusterView = buildClusterViewModel({
      infra,
      vms: vms(7),
      clusters,
      selectedClusterId: "all",
    });

    const model = buildInventoryDetailsPanelModel(
      clusterView,
      { vcenter_id: "vc-1", clusters: {} },
      "vc-2",
    );

    expect(model?.props.vcenterId).toBe("vc-2");
    expect(model?.props.vcenterVersion).toBeUndefined();
  });

  it("returns null when cluster view has no infra", () => {
    const clusterView = buildClusterViewModel({
      vms: vms(7),
      clusters,
      selectedClusterId: "missing",
    });

    expect(
      buildInventoryDetailsPanelModel(clusterView, {
        vcenter_id: "vc-1",
        clusters: {},
      }),
    ).toBeNull();
  });
});

describe("buildNetworkingInventoryModel", () => {
  it("returns networking key, networks, and environment scope label", () => {
    const clusterView = buildClusterViewModel({
      infra,
      vms: vms(7),
      clusters,
      selectedClusterId: "all",
    });

    expect(buildNetworkingInventoryModel(clusterView)).toEqual({
      key: "inventory-networking-all",
      networks: infra.networks,
      scopeLabel: "Entire environment",
    });
  });

  it("uses cluster name as scope label when scoped to a cluster", () => {
    const clusterView = buildClusterViewModel({
      infra,
      vms: vms(7),
      clusters,
      selectedClusterId: "prod",
    });

    expect(buildNetworkingInventoryModel(clusterView)?.scopeLabel).toBe("prod");
  });
});
