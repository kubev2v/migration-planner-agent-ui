import type { ReactNode } from "react";
import type { RegisteredChart } from "./chartExport.js";

export type PdfExportSectionDefinition = {
  id: string;
  label: string;
  /** When set, the leaf maps to a registered {@link RegisteredChart} id. */
  chartId?: string;
  help?: ReactNode;
  children?: PdfExportSectionDefinition[];
};

export type PdfExportSectionNode = PdfExportSectionDefinition & {
  children?: PdfExportSectionNode[];
};

export function isPdfExportSectionGroup(
  section: PdfExportSectionDefinition,
): section is PdfExportSectionNode & { children: PdfExportSectionNode[] } {
  return Boolean(section.children && section.children.length > 0);
}

/** Leaf sections that correspond to exportable chart surfaces. */
export function collectPdfExportLeaves(
  sections: readonly PdfExportSectionDefinition[],
): PdfExportSectionDefinition[] {
  const leaves: PdfExportSectionDefinition[] = [];
  for (const section of sections) {
    if (section.children?.length) {
      leaves.push(...collectPdfExportLeaves(section.children));
    } else {
      leaves.push(section);
    }
  }
  return leaves;
}

export function collectPdfExportLeafIds(
  sections: readonly PdfExportSectionDefinition[],
): string[] {
  return collectPdfExportLeaves(sections).map((leaf) => leaf.id);
}

export function isPdfExportLeafAvailable(
  leaf: PdfExportSectionDefinition,
  availableChartIds: ReadonlySet<string>,
): boolean {
  if (!leaf.chartId) {
    return true;
  }
  return availableChartIds.has(leaf.chartId);
}

export function collectAvailablePdfExportLeafIds(
  sections: readonly PdfExportSectionDefinition[],
  availableChartIds: ReadonlySet<string>,
): string[] {
  return collectPdfExportLeaves(sections)
    .filter((leaf) => isPdfExportLeafAvailable(leaf, availableChartIds))
    .map((leaf) => leaf.id);
}

export function prunePdfExportSectionTree(
  sections: readonly PdfExportSectionDefinition[],
  availableChartIds: ReadonlySet<string>,
): PdfExportSectionNode[] {
  const pruned: PdfExportSectionNode[] = [];

  for (const section of sections) {
    if (section.children?.length) {
      const children = prunePdfExportSectionTree(
        section.children,
        availableChartIds,
      );
      if (children.length === 0) {
        continue;
      }
      pruned.push({ ...section, children });
      continue;
    }

    if (!section.chartId || availableChartIds.has(section.chartId)) {
      pruned.push({ ...section });
    }
  }

  return pruned;
}

export function filterRegisteredChartsByChartIds(
  charts: RegisteredChart[],
  chartIds: ReadonlySet<string>,
): RegisteredChart[] {
  if (chartIds.size === 0) {
    return [];
  }
  return charts.filter((chart) => chartIds.has(chart.id));
}

/** Preserve `chartIds` order; drops ids that are not in `charts`. */
export function orderRegisteredChartsByChartIds(
  charts: RegisteredChart[],
  chartIds: readonly string[],
): RegisteredChart[] {
  if (chartIds.length === 0) {
    return [];
  }
  const byId = new Map(charts.map((chart) => [chart.id, chart]));
  const ordered: RegisteredChart[] = [];
  for (const id of chartIds) {
    const chart = byId.get(id);
    if (chart) {
      ordered.push(chart);
    }
  }
  return ordered;
}

export type PdfExportChartGroupSelection = {
  label: string;
  chartIds: string[];
};

/** One entry per top-level modal section that has at least one selected leaf. */
export function pdfExportSelectionToChartGroups(
  sections: readonly PdfExportSectionDefinition[],
  selectedSectionIds: ReadonlySet<string>,
): PdfExportChartGroupSelection[] {
  const groups: PdfExportChartGroupSelection[] = [];
  for (const section of sections) {
    const chartIds: string[] = [];
    for (const leaf of collectPdfExportLeaves([section])) {
      if (selectedSectionIds.has(leaf.id) && leaf.chartId) {
        chartIds.push(leaf.chartId);
      }
    }
    if (chartIds.length > 0) {
      groups.push({ label: section.label, chartIds });
    }
  }
  return groups;
}

export function pdfExportSelectionToChartIds(
  sections: readonly PdfExportSectionDefinition[],
  selectedSectionIds: ReadonlySet<string>,
): Set<string> {
  const chartIds = new Set<string>();
  for (const leaf of collectPdfExportLeaves(sections)) {
    if (!selectedSectionIds.has(leaf.id)) {
      continue;
    }
    if (leaf.chartId) {
      chartIds.add(leaf.chartId);
    }
  }
  return chartIds;
}

export function countSelectedPdfExportLeaves(
  sections: readonly PdfExportSectionDefinition[],
  selectedSectionIds: ReadonlySet<string>,
): { selected: number; total: number } {
  const leaves = collectPdfExportLeaves(sections);
  const selected = leaves.filter((leaf) =>
    selectedSectionIds.has(leaf.id),
  ).length;
  return { selected, total: leaves.length };
}

export function togglePdfExportSectionSelection(
  currentSelection: ReadonlySet<string>,
  sections: readonly PdfExportSectionDefinition[],
  sectionId: string,
  checked: boolean,
): Set<string> {
  const affectedLeaves = findPdfExportSubtreeLeaves(sections, sectionId);
  const next = new Set(currentSelection);
  for (const leaf of affectedLeaves) {
    if (checked) {
      next.add(leaf.id);
    } else {
      next.delete(leaf.id);
    }
  }
  return next;
}

function findPdfExportSubtreeLeaves(
  sections: readonly PdfExportSectionDefinition[],
  targetId: string,
): PdfExportSectionDefinition[] {
  for (const section of sections) {
    if (section.id === targetId) {
      return collectPdfExportLeaves([section]);
    }
    if (section.children?.length) {
      const found = findPdfExportSubtreeLeaves(section.children, targetId);
      if (found.length > 0) {
        return found;
      }
    }
  }
  return [];
}

export function pdfExportGroupSelectionState(
  group: PdfExportSectionDefinition,
  selectedSectionIds: ReadonlySet<string>,
  availableChartIds?: ReadonlySet<string>,
): boolean | null {
  const leaves = collectPdfExportLeaves([group]).filter((leaf) =>
    availableChartIds
      ? isPdfExportLeafAvailable(leaf, availableChartIds)
      : true,
  );
  if (leaves.length === 0) {
    return false;
  }
  const selectedCount = leaves.filter((leaf) =>
    selectedSectionIds.has(leaf.id),
  ).length;
  if (selectedCount === 0) {
    return false;
  }
  if (selectedCount === leaves.length) {
    return true;
  }
  return null;
}

export function countSelectedPdfExportLeavesForAvailability(
  sections: readonly PdfExportSectionDefinition[],
  selectedSectionIds: ReadonlySet<string>,
  availableChartIds?: ReadonlySet<string>,
): { selected: number; total: number } {
  const leaves = collectPdfExportLeaves(sections).filter((leaf) =>
    availableChartIds
      ? isPdfExportLeafAvailable(leaf, availableChartIds)
      : true,
  );
  const selected = leaves.filter((leaf) =>
    selectedSectionIds.has(leaf.id),
  ).length;
  return { selected, total: leaves.length };
}
