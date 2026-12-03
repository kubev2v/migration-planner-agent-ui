import "@testing-library/jest-dom";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { StorageDatastoreDetails } from "../StorageDatastoreDetails.js";

afterEach(() => cleanup());

describe("StorageDatastoreDetails", () => {
  it("renders summary, filters, and datastore table", async () => {
    const user = userEvent.setup();

    render(
      <StorageDatastoreDetails
        datastores={[
          {
            diskId: "mpx.vmhba0:C0:T1:L0",
            freeCapacityGB: 702,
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
        ]}
      />,
    );

    expect(screen.getByText("Storage")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Datastore capacity and backing storage across the selected vSphere inventory.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByTestId("storage-datastore-count")).toHaveTextContent(
      "2",
    );
    expect(screen.getByText("mpx.vmhba0:C0:T1:L0")).toBeInTheDocument();
    expect(
      screen.getByTestId("storage-datastore-details-table"),
    ).toBeInTheDocument();
    expect(screen.getByText("Datastore capacity")).toBeInTheDocument();
    expect(screen.getByText(/Total:/)).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /details/i })[0]);
    expect(screen.getByText("Backing-device vendor")).toBeInTheDocument();
    expect(screen.getByText("Backing-device model")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search datastores"), "naa");
    expect(
      screen.getByText("naa.60002ac0000000000000182d00021f6b"),
    ).toBeInTheDocument();
    expect(screen.queryByText("mpx.vmhba0:C0:T1:L0")).not.toBeInTheDocument();
  });

  it("shows empty state when no datastores are provided", () => {
    render(<StorageDatastoreDetails datastores={[]} />);

    expect(screen.getByText("Storage data not collected")).toBeInTheDocument();
  });
});
