import { describe, expect, it } from "vitest";
import {
  buildAgentUiPdfExportSectionTree,
  PDF_EXPORT_TAB_SECTION_IDS,
  REPORT_TAB_PDF_CHART_IDS,
} from "../overviewPdfExportSections.js";
import {
  collectPdfExportLeafIds,
  pdfExportSelectionToChartGroups,
  pdfExportSelectionToChartIds,
  prunePdfExportSectionTree,
  togglePdfExportSectionSelection,
} from "../pdfExportSections.js";

describe("pdfExportSections", () => {
  it("defines one top-level section per agent-ui report tab", () => {
    const tree = buildAgentUiPdfExportSectionTree(["architecture"]);
    expect(tree.map((section) => section.id)).toEqual([
      PDF_EXPORT_TAB_SECTION_IDS.assessment,
      PDF_EXPORT_TAB_SECTION_IDS.inventoryDetails,
      PDF_EXPORT_TAB_SECTION_IDS.applications,
      PDF_EXPORT_TAB_SECTION_IDS.appliances,
      PDF_EXPORT_TAB_SECTION_IDS.migrationRecommendations,
    ]);
  });

  it("prunes assessment leaves when charts are not registered", () => {
    const tree = buildAgentUiPdfExportSectionTree(["complexity"]);
    const pruned = prunePdfExportSectionTree(
      tree,
      new Set(["vm-migration-status", "warnings-table"]),
    );

    const assessment = pruned.find(
      (group) => group.id === PDF_EXPORT_TAB_SECTION_IDS.assessment,
    );
    expect(assessment?.children?.map((child) => child.id)).toEqual([
      "vm-migration-status",
      "warnings-table",
    ]);
  });

  it("groups selected leaves by top-level tab section", () => {
    const tree = buildAgentUiPdfExportSectionTree(["complexity"]);
    const selected = new Set([
      "vm-migration-status",
      REPORT_TAB_PDF_CHART_IDS.applications,
    ]);
    expect(pdfExportSelectionToChartGroups(tree, selected)).toEqual([
      {
        label: "Assessment report",
        chartIds: ["vm-migration-status"],
      },
      {
        label: "Applications",
        chartIds: [REPORT_TAB_PDF_CHART_IDS.applications],
      },
    ]);
  });

  it("maps selected section ids to chart ids", () => {
    const tree = buildAgentUiPdfExportSectionTree(["complexity"]);
    const selected = new Set([
      "vm-migration-status",
      REPORT_TAB_PDF_CHART_IDS.applications,
    ]);
    expect([...pdfExportSelectionToChartIds(tree, selected)].sort()).toEqual([
      REPORT_TAB_PDF_CHART_IDS.applications,
      "vm-migration-status",
    ]);
  });

  it("toggles group selection across descendant leaves", () => {
    const tree = buildAgentUiPdfExportSectionTree(["complexity"]);
    const assessmentLeaves = collectPdfExportLeafIds(
      tree.filter(
        (group) => group.id === PDF_EXPORT_TAB_SECTION_IDS.assessment,
      ),
    );
    const afterSelect = togglePdfExportSectionSelection(
      new Set(),
      tree,
      PDF_EXPORT_TAB_SECTION_IDS.assessment,
      true,
    );
    expect([...afterSelect].sort()).toEqual([...assessmentLeaves].sort());

    const afterClear = togglePdfExportSectionSelection(
      afterSelect,
      tree,
      PDF_EXPORT_TAB_SECTION_IDS.assessment,
      false,
    );
    expect(afterClear.size).toBe(0);
  });
});
