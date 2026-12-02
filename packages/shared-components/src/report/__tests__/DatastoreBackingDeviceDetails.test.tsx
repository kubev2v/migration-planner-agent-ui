import "@testing-library/jest-dom";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DatastoreBackingDeviceDetails } from "../DatastoreBackingDeviceDetails.js";
import type { StorageDatastoreRow } from "../storageDatastoreModel.js";

const sampleRow = {
  id: "ds-1",
  diskIdKey: "eco-iscsi-ds1",
  datastore: "eco-iscsi-ds1",
  type: "VMFS",
  filesystem: "VMFS 6",
  storageProtocol: "iSCSI",
  storageCategory: "Block",
  capacityGiB: "10,240 GiB",
  usedGiB: "7,168 GiB",
  freeGiB: "3,072 GiB",
  usedPercent: 70,
  totalCapacityGB: 10240,
  rawType: "VMFS",
  rawProtocol: "iSCSI",
  vendor: "3PARdata",
  model: "VV",
  attachedHosts: "esxi-01, esxi-02, esxi-03, esxi-04",
  storageIoControl: "Not available",
  deviceIds: [
    "naa.60002ac0000000000000182d00021f6b",
    "naa.60002ac0000000000000182d00021f6c",
  ],
  datastoreId: "eco-iscsi-ds1",
} satisfies StorageDatastoreRow;

afterEach(() => cleanup());

describe("DatastoreBackingDeviceDetails", () => {
  it("renders two-column backing device details", () => {
    render(<DatastoreBackingDeviceDetails row={sampleRow} />);

    expect(screen.getByText("Backing-device vendor")).toBeInTheDocument();
    expect(screen.getByText("3PARdata")).toBeInTheDocument();
    expect(screen.getByText("Backing-device model")).toBeInTheDocument();
    expect(screen.getByText("VV")).toBeInTheDocument();
    expect(screen.getByText("Attached hosts")).toBeInTheDocument();
    expect(
      screen.getByText("esxi-01, esxi-02, esxi-03, esxi-04"),
    ).toBeInTheDocument();
    expect(screen.getByText("Storage I/O control")).toBeInTheDocument();
    expect(screen.getAllByText(sampleRow.deviceIds[0]).length).toBeGreaterThan(
      0,
    );
  });
});
