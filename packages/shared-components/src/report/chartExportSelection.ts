import type { RegisteredChart } from "./chartExport.js";
import { orderRegisteredChartsByChartIds } from "./pdfExportSections.js";

export type ChartExportChartGroup = {
  label: string;
  chartIds: readonly string[];
};

export type ChartExportSelectionOptions = {
  chartIds?: readonly string[];
  chartGroups?: readonly ChartExportChartGroup[];
};

export type RegisteredChartGroup = {
  title: string;
  charts: RegisteredChart[];
};

export function resolveRegisteredChartGroups(
  registered: RegisteredChart[],
  options?: ChartExportSelectionOptions,
): RegisteredChartGroup[] {
  if (options?.chartGroups?.length) {
    return options.chartGroups
      .map((group) => ({
        title: group.label,
        charts: orderRegisteredChartsByChartIds(registered, group.chartIds),
      }))
      .filter((group) => group.charts.length > 0);
  }
  if (options?.chartIds?.length) {
    const charts = orderRegisteredChartsByChartIds(
      registered,
      options.chartIds,
    );
    return charts.length > 0 ? [{ title: "", charts }] : [];
  }
  return registered.length > 0 ? [{ title: "", charts: registered }] : [];
}
