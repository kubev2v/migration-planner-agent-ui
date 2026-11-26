import { describe, expect, it } from "vitest";
import {
  buildNetworkAdaptersInventoryTableRows,
  filterNetworkAdapterRowsBySearch,
  NETWORK_ADAPTER_NOT_REPORTED,
  NETWORK_ADAPTER_VLAN_UNKNOWN,
} from "../networkAdaptersInventoryModel.js";

describe("buildNetworkAdaptersInventoryTableRows", () => {
  it("maps NIC fields to display labels", () => {
    const [row] = buildNetworkAdaptersInventoryTableRows([
      {
        network: "Production",
        adapter: "VMXNET3",
        vlanId: "341",
        mac: "00:50:56:aa:bb:01",
        ipv4Addresses: ["10.1.2.3/24", "192.168.0.5"],
        ipv6Addresses: ["fe80::1"],
      },
    ]);
    expect(row).toMatchObject({
      networkLabel: "Production",
      modelLabel: "VMXNET3",
      vlanLabel: "341",
      macLabel: "00:50:56:aa:bb:01",
      ipv4Label: "10.1.2.3/24, 192.168.0.5",
      ipv6Label: "fe80::1",
    });
  });

  it("uses Not reported and Unknown for missing values", () => {
    const [row] = buildNetworkAdaptersInventoryTableRows([
      {
        network: "Management",
        ipv4Addresses: [],
      },
    ]);
    expect(row).toMatchObject({
      modelLabel: NETWORK_ADAPTER_NOT_REPORTED,
      vlanLabel: NETWORK_ADAPTER_VLAN_UNKNOWN,
      macLabel: NETWORK_ADAPTER_NOT_REPORTED,
      ipv4Label: NETWORK_ADAPTER_NOT_REPORTED,
      ipv6Label: NETWORK_ADAPTER_NOT_REPORTED,
    });
  });
});

describe("filterNetworkAdapterRowsBySearch", () => {
  it("filters by network name and MAC", () => {
    const rows = buildNetworkAdaptersInventoryTableRows([
      { network: "Backup", mac: "00:50:56:01" },
      { network: "Production", mac: "00:50:56:02" },
    ]);
    expect(filterNetworkAdapterRowsBySearch(rows, "backup")).toHaveLength(1);
    expect(filterNetworkAdapterRowsBySearch(rows, "00:50:56:02")).toHaveLength(
      1,
    );
  });
});
