import {
  createContext,
  type RefCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  type ChartExportMeta,
  type ChartExportView,
  chartPngFilename,
  type PdfTextPage,
  type RegisteredChart,
} from "./chartExport.js";
import type {
  ChartExportChartGroup,
  ChartExportSelectionOptions,
} from "./chartExportSelection.js";

export type ChartExportFormat = "pdf" | "png" | "html";

export type { ChartExportChartGroup, ChartExportSelectionOptions };

/** @deprecated Use {@link ChartExportChartGroup} */
export type PdfExportChartGroup = ChartExportChartGroup;

export type DownloadPdfOptions = ChartExportSelectionOptions & {
  /** Native-text pages appended after the captured chart images. */
  extraPages?: PdfTextPage[];
};

export type DownloadHtmlOptions = ChartExportSelectionOptions;

export type DownloadPngOptions = ChartExportSelectionOptions;

export type ChartExportApi = {
  downloadChart: (id: string) => Promise<void>;
  downloadAll: (options?: DownloadPngOptions) => Promise<void>;
  /** Bumps when export surfaces register or unregister. */
  registryVersion: number;
  /** Registered chart export surface ids currently connected in the document. */
  getRegisteredChartIds: () => string[];
  downloadPdf: (
    documentTitle: string,
    options?: DownloadPdfOptions,
  ) => Promise<void>;
  downloadHtml: (
    documentTitle: string,
    options?: DownloadHtmlOptions,
  ) => Promise<void>;
  downloadingChartId: string | null;
  exportingFormat: ChartExportFormat | null;
  exportLoadingLabel: string | null;
  isExportingAll: boolean;
  isBusy: boolean;
  exportError: string | null;
  clearExportError: () => void;
};

export type ChartExportRegistry = {
  register: (chart: RegisteredChart) => () => void;
};

export const ChartExportRegistryContext =
  createContext<ChartExportRegistry | null>(null);
export const ChartExportApiContext = createContext<ChartExportApi | null>(null);

export function useChartExport(): ChartExportApi | null {
  return useContext(ChartExportApiContext);
}

export function useRegisterChart({
  id,
  title,
  filename,
  exportViews,
  activeExportViewId,
  setExportView,
}: ChartExportMeta & {
  exportViews?: ChartExportView[];
  activeExportViewId?: string;
  setExportView?: (viewId: string) => Promise<void>;
}): RefCallback<HTMLElement> {
  const registry = useContext(ChartExportRegistryContext);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const resolvedFilename = filename ?? chartPngFilename(title, id);

  useEffect(() => {
    if (!registry || !element) {
      return;
    }
    return registry.register({
      id,
      title,
      filename: resolvedFilename,
      element,
      exportViews,
      activeExportViewId,
      setExportView,
    });
  }, [
    activeExportViewId,
    element,
    exportViews,
    id,
    registry,
    resolvedFilename,
    setExportView,
    title,
  ]);

  return setElement;
}
