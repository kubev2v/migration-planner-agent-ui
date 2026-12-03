import { describe, expect, it } from "vitest";
import {
  buildStorageCapacitySummary,
  buildStorageDatastoreRows,
  filterStorageDatastoreRows,
  formatCapacityGiB,
  formatDatastoreDisplayName,
  STORAGE_DATASTORE_FILTER_ALL,
} from "../storageDatastoreModel.js";

const sampleDatastores = [
  {
    diskId: "N/A",
    freeCapacityGB: 1048481,
    totalCapacityGB: 1048576,
    type: "VVOL",
    protocolType: "N/A",
  },
  {
    diskId: "mpx.vmhba0:C0:T1:L0",
    freeCapacityGB: 702,
    totalCapacityGB: 766,
    type: "VMFS",
    protocolType: "SAS",
  },
  {
    diskId: "mpx.vmhba0:C0:T1:L0",
    freeCapacityGB: 742,
    totalCapacityGB: 766,
    type: "VMFS",
    protocolType: "SAS",
  },
  {
    diskId: "naa.60002ac0000000000000182d00021f6b",
    freeCapacityGB: 1340,
    totalCapacityGB: 3072,
    type: "VMFS",
    protocolType: "iSCSI",
    storageProtocol: "Block",
  },
];

describe("storageDatastoreModel", () => {
  it("formats display names and capacities", () => {
    expect(formatDatastoreDisplayName("N/A")).toBe("Not available");
    expect(formatDatastoreDisplayName("naa.123")).toBe("naa.123");
    expect(formatCapacityGiB(3072)).toBe("3,072 GiB");
  });

  it("deduplicates datastores and maps table rows", () => {
    const rows = buildStorageDatastoreRows(sampleDatastores);

    expect(rows).toHaveLength(4);
    expect(rows.some((row) => row.datastore === "Not available")).toBe(true);
    expect(
      rows.find((row) => row.storageProtocol === "iSCSI")?.storageCategory,
    ).toBe("Block");
    expect(
      rows.find((row) => row.storageProtocol === "iSCSI")?.usedPercent,
    ).toBeCloseTo(56.38, 1);
  });

  it("builds aggregate capacity summary", () => {
    const rows = buildStorageDatastoreRows(sampleDatastores);
    const summary = buildStorageCapacitySummary(rows);

    expect(summary.datastoreCount).toBe(4);
    expect(summary.totalCapacityGB).toBe(1048576 + 766 + 3072);
    expect(summary.usedPercent).toBeGreaterThan(0);
  });

  it("filters rows by search, type, and protocol", () => {
    const rows = buildStorageDatastoreRows(sampleDatastores);

    expect(
      filterStorageDatastoreRows(rows, {
        search: "naa",
        typeFilter: STORAGE_DATASTORE_FILTER_ALL,
        protocolFilter: STORAGE_DATASTORE_FILTER_ALL,
      }),
    ).toHaveLength(1);

    expect(
      filterStorageDatastoreRows(rows, {
        search: "",
        typeFilter: "VMFS",
        protocolFilter: "SAS",
      }),
    ).toHaveLength(2);
  });

  it("formats VMFS versions and storage I/O control", () => {
    const rows = buildStorageDatastoreRows([
      {
        diskId: "eco-iscsi-ds1",
        type: "VMFS",
        filesystemType: "VMFS",
        filesystemMajorVersion: 6,
        protocolType: "iSCSI",
        storageProtocol: "Block",
        totalCapacityGB: 10240,
        freeCapacityGB: 3072,
        vendor: "3PARdata",
        model: "VV",
        hostId: "esxi-01, esxi-02",
      },
    ]);

    expect(rows[0]?.filesystem).toBe("VMFS 6");
    expect(rows[0]?.storageIoControl).toBe("Not available");
  });

  it("labels VVOL filesystem and missing protocol as not applicable", () => {
    const rows = buildStorageDatastoreRows([
      {
        diskId: "pure-vvol",
        type: "VVOL",
        protocolType: "iSCSI",
        totalCapacityGB: 16384,
        freeCapacityGB: 8192,
      },
    ]);

    expect(rows[0]?.filesystem).toBe("Not applicable");
    expect(rows[0]?.storageCategory).toBe("Not applicable");
    expect(rows[0]?.storageProtocol).toBe("iSCSI");
  });
});
