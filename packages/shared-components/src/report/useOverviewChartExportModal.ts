import { useCallback, useMemo, useState } from "react";
import {
  type ChartExportApi,
  type ChartExportFormat,
  useChartExport,
} from "./chartExportContext.js";
import {
  type PdfExportSectionDefinition,
  type PdfExportSectionNode,
  pdfExportSelectionToChartGroups,
} from "./pdfExportSections.js";

export type UseOverviewChartExportModalOptions = {
  documentTitle: string;
  sectionTree: PdfExportSectionDefinition[];
  /** Runs before capture (e.g. prefetch tab data). */
  onPrepareExport?: (chartIds: string[]) => void | Promise<void>;
  /** Runs after download finishes or is skipped (e.g. clear prefetch flags). */
  onExportComplete?: () => void;
};

const CHART_REGISTRY_WAIT_MS = 8_000;

async function waitForRegisteredChartIds(
  chartExport: ChartExportApi,
  chartIds: readonly string[],
): Promise<void> {
  if (chartIds.length === 0) {
    return;
  }
  const deadline = Date.now() + CHART_REGISTRY_WAIT_MS;
  return new Promise((resolve) => {
    const step = () => {
      const registered = new Set(chartExport.getRegisteredChartIds());
      if (chartIds.every((id) => registered.has(id)) || Date.now() > deadline) {
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };
    step();
  });
}

export function useOverviewChartExportModal({
  documentTitle,
  onPrepareExport,
  onExportComplete,
  sectionTree: fullSectionTree,
}: UseOverviewChartExportModalOptions) {
  const chartExport = useChartExport();
  const [isOpen, setIsOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ChartExportFormat>("pdf");

  const availableChartIds = useMemo(() => {
    return new Set(chartExport?.getRegisteredChartIds() ?? []);
  }, [chartExport]);

  const sectionTree = fullSectionTree as PdfExportSectionNode[];

  const openExportModal = useCallback(
    (format: ChartExportFormat) => {
      if (!chartExport) {
        console.warn(
          "Chart export modal opened outside ChartExportProvider; no sections will be available.",
        );
      }
      setExportFormat(format);
      setIsOpen(true);
    },
    [chartExport],
  );

  const closeModal = useCallback(() => {
    if (!chartExport?.isBusy) {
      setIsOpen(false);
    }
  }, [chartExport?.isBusy]);

  const confirmExport = useCallback(
    async (selectedSectionIds: string[]) => {
      if (!chartExport) {
        return;
      }
      try {
        const registeredBefore = new Set(chartExport.getRegisteredChartIds());
        const selection = new Set(selectedSectionIds);
        const selectedGroups = pdfExportSelectionToChartGroups(
          fullSectionTree,
          selection,
        );
        const selectedChartIds = selectedGroups.flatMap(
          (group) => group.chartIds,
        );
        const pendingPrefetch = selectedChartIds.filter(
          (id) => !registeredBefore.has(id),
        );

        if (selectedChartIds.length === 0) {
          console.warn(
            `${exportFormat.toUpperCase()} export skipped: no chart sections were selected.`,
          );
          return;
        }

        await onPrepareExport?.(selectedChartIds);

        const registeredAfterPrepare = new Set(
          chartExport.getRegisteredChartIds(),
        );
        const stillPending = pendingPrefetch.filter(
          (id) => !registeredAfterPrepare.has(id),
        );
        await waitForRegisteredChartIds(chartExport, stillPending);

        const registeredFinal = new Set(chartExport.getRegisteredChartIds());
        const chartGroups = selectedGroups
          .map((group) => ({
            label: group.label,
            chartIds: group.chartIds.filter((id) => registeredFinal.has(id)),
          }))
          .filter((group) => group.chartIds.length > 0);
        if (chartGroups.length === 0) {
          console.warn(
            `${exportFormat.toUpperCase()} export skipped: no registered charts match the current selection.`,
          );
          return;
        }

        setIsOpen(false);
        const selectionOptions = { chartGroups };
        if (exportFormat === "pdf") {
          await chartExport.downloadPdf(documentTitle, selectionOptions);
        } else if (exportFormat === "html") {
          await chartExport.downloadHtml(documentTitle, selectionOptions);
        } else {
          await chartExport.downloadAll(selectionOptions);
        }
      } finally {
        onExportComplete?.();
      }
    },
    [
      chartExport,
      documentTitle,
      exportFormat,
      fullSectionTree,
      onExportComplete,
      onPrepareExport,
    ],
  );

  return {
    isOpen,
    exportFormat,
    sectionTree,
    availableChartIds,
    openExportModal,
    closeModal,
    confirmExport,
    isExporting: Boolean(chartExport?.isBusy),
  };
}

/** @deprecated Use {@link useOverviewChartExportModal} */
export type UseOverviewPdfExportModalOptions =
  UseOverviewChartExportModalOptions;

/** @deprecated Use {@link useOverviewChartExportModal} */
export function useOverviewPdfExportModal(
  options: UseOverviewPdfExportModalOptions,
) {
  const modal = useOverviewChartExportModal(options);
  return {
    ...modal,
    openModal: () => modal.openExportModal("pdf"),
  };
}
