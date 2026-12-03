import "@testing-library/jest-dom";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EsxiHostHardwareDetails } from "../EsxiHostHardwareDetails.js";

afterEach(() => cleanup());

describe("EsxiHostHardwareDetails", () => {
  it("renders the hardware table with formatted values", () => {
    render(
      <EsxiHostHardwareDetails
        hosts={[
          {
            id: "host-3152",
            vendor: "HPE",
            model: "ProLiant DL380 Gen10",
            cpuSockets: 2,
            cpuCores: 32,
            memoryMB: 261734,
          },
        ]}
      />,
    );

    expect(screen.getByText("ESXi host hardware details")).toBeInTheDocument();
    expect(screen.getByText("host-3152")).toBeInTheDocument();
    expect(screen.getByText("ProLiant DL380 Gen10")).toBeInTheDocument();
    expect(screen.getByText("255.6 GiB")).toBeInTheDocument();
    expect(
      screen.getByTestId("esxi-host-hardware-details-table"),
    ).toBeInTheDocument();
  });

  it("shows empty state when no hosts are provided", () => {
    render(<EsxiHostHardwareDetails hosts={[]} />);

    expect(
      screen.getByText("ESXi host hardware data not collected"),
    ).toBeInTheDocument();
  });
});
