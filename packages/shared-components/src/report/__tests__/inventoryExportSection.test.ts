import { describe, expect, it } from "vitest";
import type { ChartCaptureSource } from "../chartExport.js";
import {
  buildInventoryPdfTocEntries,
  INVENTORY_DETAILS_PDF_SECTION_TITLE,
  sortChartsForPdfExport,
} from "../inventoryExportSection.js";

const source = (id: string, title: string): ChartCaptureSource => ({
  id,
  title,
  filename: `${id}.png`,
  capture: async () => {
    throw new Error("not used in unit test");
  },
});

describe("inventoryExportSection", () => {
  it("places inventory detail charts after migration charts in a stable order", () => {
    const charts = [
      source("vm-power-states", "VM power states"),
      source("storage-datastore-details", "Storage"),
      source("host-power-states", "ESXi host power states"),
      source("infrastructure-summary", "Infrastructure summary"),
      source("vcenter-cluster-details", "vCenter cluster details"),
      source("esxi-host-hardware-details", "ESXi host hardware details"),
    ];

    const sorted = sortChartsForPdfExport(charts);
    expect(sorted.map((chart) => chart.id)).toEqual([
      "vm-power-states",
      "host-power-states",
      "infrastructure-summary",
      "vcenter-cluster-details",
      "esxi-host-hardware-details",
      "storage-datastore-details",
    ]);
  });

  it("builds a nested inventory section in the PDF table of contents", () => {
    const toc = buildInventoryPdfTocEntries([
      source("cpu-memory", "CPU & memory"),
      source("infrastructure-summary", "Infrastructure summary"),
      source("storage-datastore-details", "Storage"),
    ]);

    expect(toc).toEqual([
      { kind: "item", title: "CPU & memory" },
      { kind: "section", title: INVENTORY_DETAILS_PDF_SECTION_TITLE },
      { kind: "item", title: "Infrastructure summary", indent: true },
      { kind: "item", title: "Storage", indent: true },
    ]);
  });
});
