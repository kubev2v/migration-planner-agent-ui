import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReportCollectionMetadata } from "../ReportCollectionMetadata.js";
import { formatReportCollectionLineTimestamp } from "../reportCollectionTimestamps.js";

describe("ReportCollectionMetadata", () => {
  it("renders dotted labels and formatted timestamps", () => {
    const collected = new Date("2026-08-17T10:30:00");
    const updated = new Date("2026-08-17T12:45:00");

    const { container } = render(
      <ReportCollectionMetadata
        collectionTime={collected}
        inventoryBuiltAt={updated}
      />,
    );

    expect(screen.getByText("Data collected on:")).toBeInTheDocument();
    expect(screen.getByText("Last updated:")).toBeInTheDocument();
    expect(container.textContent).toContain(
      formatReportCollectionLineTimestamp(collected),
    );
    expect(container.textContent).toContain(
      formatReportCollectionLineTimestamp(updated),
    );
  });
});
