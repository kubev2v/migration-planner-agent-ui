import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { NetworkAdaptersInventoryDetails } from "../NetworkAdaptersInventoryDetails.js";

describe("NetworkAdaptersInventoryDetails", () => {
  it("renders adapter rows and filters by search", async () => {
    const user = userEvent.setup();
    render(
      <NetworkAdaptersInventoryDetails
        adapters={[
          {
            network: "Production",
            adapter: "VMXNET3",
            vlanId: "341",
            mac: "00:50:56:aa:bb:01",
            ipv4Addresses: ["10.0.0.1"],
          },
          {
            network: "Backup",
            adapter: "VMXNET3",
            vlanId: "0",
            mac: "00:50:56:aa:bb:02",
          },
        ]}
      />,
    );

    expect(screen.getByText("Network adapters")).toBeInTheDocument();
    expect(screen.getByText("Production")).toBeInTheDocument();
    expect(screen.getByText("Backup")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search network adapters"), "back");
    expect(screen.queryByText("Production")).not.toBeInTheDocument();
    expect(screen.getByText("Backup")).toBeInTheDocument();
  });

  it("shows empty state when no adapters are present", () => {
    render(<NetworkAdaptersInventoryDetails adapters={[]} />);
    expect(
      screen.getByText("Network adapter data not collected"),
    ).toBeInTheDocument();
  });

  it("shows a loading spinner when loading", () => {
    render(<NetworkAdaptersInventoryDetails adapters={[]} loading />);
    expect(
      screen.getByLabelText("Loading network adapters"),
    ).toBeInTheDocument();
  });
});
