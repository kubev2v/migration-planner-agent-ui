import "@testing-library/jest-dom";

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InventoryDetailsPanel } from "../InventoryDetailsPanel.js";

vi.mock("../InfrastructureSummary.js", () => ({
  InfrastructureSummary: (): JSX.Element => <div data-testid="infra-summary" />,
}));

vi.mock("../VCenterClusterDetails.js", () => ({
  VCenterClusterDetails: (): JSX.Element => (
    <div data-testid="cluster-details" />
  ),
}));

vi.mock("../EsxiHostHardwareDetails.js", () => ({
  EsxiHostHardwareDetails: (): JSX.Element => (
    <div data-testid="esxi-host-hardware" />
  ),
}));

vi.mock("../StorageDatastoreDetails.js", () => ({
  StorageDatastoreDetails: (): JSX.Element => (
    <div data-testid="storage-datastore-details" />
  ),
}));

describe("InventoryDetailsPanel", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders inventory detail cards", () => {
    render(
      <InventoryDetailsPanel
        infra={{
          hosts: [],
          datastores: [{ diskId: "ds-1", type: "VMFS" }],
        }}
      />,
    );

    expect(screen.getByTestId("infra-summary")).toBeInTheDocument();
    expect(screen.getByTestId("cluster-details")).toBeInTheDocument();
    expect(screen.getByTestId("esxi-host-hardware")).toBeInTheDocument();
    expect(screen.getByTestId("storage-datastore-details")).toBeInTheDocument();
  });

  it("shows a message when a cluster scope has no data", () => {
    render(
      <InventoryDetailsPanel
        infra={{ hosts: [], datastores: [] }}
        isAggregateView={false}
        clusterFound={false}
      />,
    );

    expect(
      screen.getByText("No data is available for the selected cluster."),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("storage-datastore-details")).toBeNull();
  });
});
