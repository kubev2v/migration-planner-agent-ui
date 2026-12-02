import "@testing-library/jest-dom";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StorageCapacitySummaryBar } from "../StorageCapacitySummaryBar.js";

afterEach(() => cleanup());

describe("StorageCapacitySummaryBar", () => {
  it("renders PatternFly capacity summary layout", () => {
    render(
      <StorageCapacitySummaryBar
        summary={{
          datastoreCount: 6,
          totalCapacityGB: 60416,
          usedCapacityGB: 33536,
          freeCapacityGB: 26880,
          usedPercent: 55.5,
          freePercent: 44.5,
        }}
      />,
    );

    expect(screen.getByText("Datastores")).toBeInTheDocument();
    expect(screen.getByTestId("storage-datastore-count")).toHaveTextContent(
      "6",
    );
    expect(screen.getByText("Datastore capacity")).toBeInTheDocument();
    const summaryText = document.body.textContent ?? "";
    expect(summaryText).toContain("60,416 GiB");
    expect(summaryText).toContain("33,536 GiB");
    expect(summaryText).toContain("55.5%");
    expect(summaryText).toContain("26,880 GiB");
    expect(summaryText).toContain("44.5%");
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });
});
