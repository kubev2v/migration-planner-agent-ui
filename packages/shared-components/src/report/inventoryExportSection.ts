import type { ChartCaptureSource } from "./chartExport.js";

export const INVENTORY_DETAILS_PDF_SECTION_TITLE = "Inventory details";

/** Chart export ids for the Inventory details tab, in PDF order. */
export const INVENTORY_DETAIL_CHART_IDS = [
  "infrastructure-summary",
  "vcenter-cluster-details",
  "esxi-host-hardware-details",
  "storage-datastore-details",
  "networking-inventory-details",
] as const;

const inventoryChartIdSet = new Set<string>(INVENTORY_DETAIL_CHART_IDS);

export const isInventoryDetailChartId = (chartId: string): boolean =>
  inventoryChartIdSet.has(chartId);

const chartBaseId = (chartId: string): string =>
  chartId.split("--")[0] ?? chartId;

export const sortChartsForPdfExport = (
  charts: ChartCaptureSource[],
): ChartCaptureSource[] => {
  const migrationCharts = charts.filter(
    (chart) => !isInventoryDetailChartId(chartBaseId(chart.id)),
  );

  const inventoryCharts = INVENTORY_DETAIL_CHART_IDS.flatMap((id) =>
    charts.filter((chart) => chart.id === id || chart.id.startsWith(`${id}--`)),
  );

  return [...migrationCharts, ...inventoryCharts];
};

export type PdfTocEntry =
  | { kind: "section"; title: string }
  | { kind: "item"; title: string; indent?: boolean };

export const buildInventoryPdfTocEntries = (
  charts: ChartCaptureSource[],
): PdfTocEntry[] => {
  const sorted = sortChartsForPdfExport(charts);
  const entries: PdfTocEntry[] = [];
  let inventorySectionAdded = false;

  for (const chart of sorted) {
    const baseId = chartBaseId(chart.id);
    if (isInventoryDetailChartId(baseId)) {
      if (!inventorySectionAdded) {
        entries.push({
          kind: "section",
          title: INVENTORY_DETAILS_PDF_SECTION_TITLE,
        });
        inventorySectionAdded = true;
      }
      entries.push({ kind: "item", title: chart.title, indent: true });
    } else {
      entries.push({ kind: "item", title: chart.title });
    }
  }

  return entries;
};
