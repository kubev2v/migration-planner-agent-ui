import "@testing-library/jest-dom";

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  buildAgentUiPdfExportSectionTree,
  REPORT_TAB_PDF_CHART_IDS,
} from "../overviewPdfExportSections.js";
import { PdfExportModal } from "../PdfExportModal.js";

const sampleSections = buildAgentUiPdfExportSectionTree([
  "complexity",
  "architecture",
]);
const availableChartIds = new Set([
  "vm-migration-status",
  "os-distribution",
  "cpu-memory-overview",
  REPORT_TAB_PDF_CHART_IDS.applications,
]);

describe("PdfExportModal", () => {
  it("toggles a leaf section off and on", async () => {
    const user = userEvent.setup();
    const onExport = vi.fn();

    render(
      <PdfExportModal
        isOpen
        sections={sampleSections}
        availableChartIds={availableChartIds}
        onClose={vi.fn()}
        onExport={onExport}
      />,
    );

    expect(
      screen.queryByRole("heading", { name: "Sections to include" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText(/items selected$/)).toBeInTheDocument();

    const vmStatus = screen.getByLabelText("VM migration status");
    expect(vmStatus).toBeChecked();

    await user.click(vmStatus);
    expect(vmStatus).not.toBeChecked();

    await user.click(vmStatus);
    expect(vmStatus).toBeChecked();
  });

  it("collapses and expands the assessment report group", async () => {
    const user = userEvent.setup();

    render(
      <PdfExportModal
        isOpen
        sections={sampleSections}
        availableChartIds={availableChartIds}
        onClose={vi.fn()}
        onExport={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("VM migration status")).toBeInTheDocument();

    await user.click(
      screen.getAllByRole("button", { name: "Collapse section" })[0],
    );
    expect(
      screen.queryByLabelText("VM migration status"),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getAllByRole("button", { name: "Expand section" })[0],
    );
    expect(screen.getByLabelText("VM migration status")).toBeInTheDocument();
  });
});
