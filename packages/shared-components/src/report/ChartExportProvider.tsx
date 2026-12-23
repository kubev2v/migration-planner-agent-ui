import {
  type FC,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  captureChartSourcesForBulkExport,
  captureVisibleChartElement,
} from "./captureChartElement.js";
import {
  type ChartCaptureSource,
  type ChartExportFile,
  canvasToBlob,
  downloadBlob,
  type PdfTextPage,
  type RegisteredChart,
  releaseCanvas,
  restoreChartExportViews,
  slugifyExportName,
  sortRegisteredChartsByDocumentOrder,
  toBulkChartCaptureSources,
} from "./chartExport.js";
import {
  type ChartExportApi,
  ChartExportApiContext,
  type ChartExportFormat,
  type ChartExportRegistry,
  ChartExportRegistryContext,
  type DownloadHtmlOptions,
  type DownloadPdfOptions,
  type DownloadPngOptions,
} from "./chartExportContext.js";
import { getChartExportFilename } from "./chartExportFilenames.js";
import { resolveRegisteredChartGroups } from "./chartExportSelection.js";
import type { HtmlChartDocumentGroup } from "./htmlExport.js";
import type { PdfChartDocumentGroup } from "./pdfExport.js";

export type CaptureChartElement = (
  element: HTMLElement,
  options?: import("./captureChartElement.js").CaptureChartElementOptions,
) => Promise<HTMLCanvasElement>;
export type ZipChartFiles = (files: ChartExportFile[]) => Promise<Blob>;
export type EncodeChartPng = (canvas: HTMLCanvasElement) => Promise<Blob>;
export type BuildHtmlDocument = (
  groups: HtmlChartDocumentGroup[],
  documentTitle: string,
) => Promise<Blob>;

export type BuildPdfDocument = (
  groups: PdfChartDocumentGroup[],
  documentTitle: string,
  extraPages?: PdfTextPage[],
) => Promise<Blob>;

export type {
  ChartExportApi,
  ChartExportFormat,
} from "./chartExportContext.js";
export { useChartExport, useRegisterChart } from "./chartExportContext.js";

export interface ChartExportProviderProps {
  children: ReactNode;
  capture?: CaptureChartElement;
  zipFiles?: ZipChartFiles;
  encodePng?: EncodeChartPng;
  buildPdf?: BuildPdfDocument;
  buildHtml?: BuildHtmlDocument;
  downloadFile?: (blob: Blob, filename: string) => void;
  getZipFilename?: () => string;
  getPdfFilename?: () => string;
  getHtmlFilename?: () => string;
}

const EXPORT_LOADING_LABELS: Record<ChartExportFormat, string> = {
  pdf: "Generating PDF...",
  png: "Generating PNG...",
  html: "Generating HTML...",
};

const defaultZipFilename = (): string => getChartExportFilename("zip");
const defaultPdfFilename = (): string => getChartExportFilename("pdf");
const defaultHtmlFilename = (): string => getChartExportFilename("html");

async function resolveCapture(
  override?: CaptureChartElement,
): Promise<CaptureChartElement> {
  if (override) {
    return override;
  }
  const { captureChartElement } = await import("./captureChartElement.js");
  return captureChartElement;
}

async function resolvePrepareElement(): Promise<
  ((element: HTMLElement) => () => void) | undefined
> {
  // `captureChartElement` already reveals hidden tab ancestors for the capture.
  return undefined;
}

async function resolveZip(override?: ZipChartFiles): Promise<ZipChartFiles> {
  if (override) {
    return override;
  }
  const { zipChartPngs } = await import("./zipChartPngs.js");
  return zipChartPngs;
}

async function resolvePdf(
  override?: BuildPdfDocument,
): Promise<BuildPdfDocument> {
  if (override) {
    return override;
  }
  const { buildPdfFromChartGroups } = await import("./pdfExport.js");
  return buildPdfFromChartGroups;
}

async function resolveHtml(
  override?: BuildHtmlDocument,
): Promise<BuildHtmlDocument> {
  if (override) {
    return override;
  }
  const { buildHtmlFromChartGroups } = await import("./htmlExport.js");
  return buildHtmlFromChartGroups;
}

function toCaptureSources(
  charts: RegisteredChart[],
  capture: CaptureChartElement,
  prepareElement?: (element: HTMLElement) => () => void,
): ChartCaptureSource[] {
  return toBulkChartCaptureSources(charts, capture, prepareElement);
}

export const ChartExportProvider: FC<ChartExportProviderProps> = ({
  children,
  capture,
  zipFiles,
  encodePng = canvasToBlob,
  buildPdf,
  buildHtml,
  downloadFile = downloadBlob,
  getZipFilename = defaultZipFilename,
  getPdfFilename = defaultPdfFilename,
  getHtmlFilename = defaultHtmlFilename,
}) => {
  const chartsRef = useRef(new Map<string, RegisteredChart>());
  const isBusyRef = useRef(false);
  const [downloadingChartId, setDownloadingChartId] = useState<string | null>(
    null,
  );
  const [exportingFormat, setExportingFormat] =
    useState<ChartExportFormat | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [registryVersion, setRegistryVersion] = useState(0);

  const registry = useMemo<ChartExportRegistry>(
    () => ({
      register(chart) {
        const existing = chartsRef.current.get(chart.id);
        if (
          existing &&
          existing.element !== chart.element &&
          existing.element.isConnected
        ) {
          console.warn(
            `Duplicate chart export id "${chart.id}". The previous chart will not be exported.`,
          );
        }
        const unchanged =
          existing?.element === chart.element &&
          existing.title === chart.title &&
          existing.filename === chart.filename &&
          existing.activeExportViewId === chart.activeExportViewId &&
          existing.exportViews === chart.exportViews &&
          existing.setExportView === chart.setExportView;
        chartsRef.current.set(chart.id, chart);
        if (!unchanged) {
          setRegistryVersion((version) => version + 1);
        }
        return () => {
          const current = chartsRef.current.get(chart.id);
          if (current?.element === chart.element) {
            chartsRef.current.delete(chart.id);
            setRegistryVersion((version) => version + 1);
          }
        };
      },
    }),
    [],
  );

  const listCharts = useCallback((): RegisteredChart[] => {
    return sortRegisteredChartsByDocumentOrder(
      Array.from(chartsRef.current.values()).filter(
        (chart) => chart.element.isConnected,
      ),
    );
  }, []);

  const getRegisteredChartIds = useCallback((): string[] => {
    return listCharts().map((chart) => chart.id);
  }, [listCharts]);

  const runCapture = useCallback(
    async (
      work: () => Promise<void>,
      chartId: string | null,
      format: ChartExportFormat,
    ) => {
      if (isBusyRef.current) {
        return;
      }

      isBusyRef.current = true;
      setExportError(null);
      if (chartId) {
        setDownloadingChartId(chartId);
      } else {
        setExportingFormat(format);
      }

      try {
        await work();
      } catch (error) {
        console.error(`Error exporting ${format}:`, error);
        setExportError(
          `Failed to export ${format.toUpperCase()}. Please try again.`,
        );
      } finally {
        isBusyRef.current = false;
        setDownloadingChartId(null);
        setExportingFormat(null);
      }
    },
    [],
  );

  const downloadChart = useCallback(
    async (id: string) => {
      await runCapture(
        async () => {
          const chart = chartsRef.current.get(id);
          if (!chart?.element.isConnected) {
            throw new Error("The chart is not ready to export yet.");
          }
          const captureFn = await resolveCapture(capture);
          const doubled_scale = 2;
          const canvas = await captureFn(chart.element, {
            scale: doubled_scale,
          });
          try {
            downloadFile(await encodePng(canvas), chart.filename);
          } finally {
            releaseCanvas(canvas);
          }
        },
        id,
        "png",
      );
    },
    [capture, downloadFile, encodePng, runCapture],
  );

  const downloadAll = useCallback(
    async (options?: DownloadPngOptions) => {
      await runCapture(
        async () => {
          const registered = listCharts();
          const documentGroups = resolveRegisteredChartGroups(
            registered,
            options,
          );
          const chartsForRestore = documentGroups.flatMap(
            (group) => group.charts,
          );
          if (chartsForRestore.length === 0) {
            throw new Error("The report is not ready to export yet.");
          }
          const captureFn = await resolveCapture(capture);
          const prepareElement = await resolvePrepareElement();
          const zipFn = await resolveZip(zipFiles);
          const filePlans: {
            prefix: string;
            source: ChartCaptureSource;
          }[] = [];
          for (const group of documentGroups) {
            const prefix = group.title
              ? `${slugifyExportName(group.title)}-`
              : "";
            for (const source of toCaptureSources(
              group.charts,
              captureFn,
              prepareElement,
            )) {
              filePlans.push({ prefix, source });
            }
          }
          try {
            const captureRevealedSurface =
              capture ??
              ((element: HTMLElement) => captureVisibleChartElement(element));
            const canvases = await captureChartSourcesForBulkExport(
              filePlans.map((plan) => plan.source),
              captureRevealedSurface,
            );
            const files: ChartExportFile[] = await Promise.all(
              canvases.map(async (canvas, index) => {
                const plan = filePlans[index];
                if (!plan) {
                  throw new Error("Missing export plan for captured chart.");
                }
                try {
                  return {
                    filename: `${String(index + 1).padStart(2, "0")}-${plan.prefix}${plan.source.filename}`,
                    blob: await encodePng(canvas),
                  };
                } finally {
                  releaseCanvas(canvas);
                }
              }),
            );
            downloadFile(await zipFn(files), getZipFilename());
          } finally {
            await restoreChartExportViews(chartsForRestore);
          }
        },
        null,
        "png",
      );
    },
    [
      capture,
      downloadFile,
      encodePng,
      getZipFilename,
      listCharts,
      runCapture,
      zipFiles,
    ],
  );

  const downloadPdf = useCallback(
    async (documentTitle: string, options?: DownloadPdfOptions) => {
      const extraPages = options?.extraPages;
      await runCapture(
        async () => {
          const registered = listCharts();
          const documentGroups = resolveRegisteredChartGroups(
            registered,
            options,
          );

          const chartsForRestore = documentGroups.flatMap(
            (group) => group.charts,
          );
          if (
            chartsForRestore.length === 0 &&
            (extraPages?.length ?? 0) === 0
          ) {
            throw new Error("The report is not ready to export yet.");
          }
          const captureFn = await resolveCapture(capture);
          const prepareElement = await resolvePrepareElement();
          const build = await resolvePdf(buildPdf);
          try {
            downloadFile(
              await build(
                documentGroups.map((group) => ({
                  title: group.title,
                  charts: toCaptureSources(
                    group.charts,
                    captureFn,
                    prepareElement,
                  ),
                })),
                documentTitle,
                extraPages,
              ),
              getPdfFilename(),
            );
          } finally {
            await restoreChartExportViews(chartsForRestore);
          }
        },
        null,
        "pdf",
      );
    },
    [buildPdf, capture, downloadFile, getPdfFilename, listCharts, runCapture],
  );

  const downloadHtml = useCallback(
    async (documentTitle: string, options?: DownloadHtmlOptions) => {
      await runCapture(
        async () => {
          const registered = listCharts();
          const documentGroups = resolveRegisteredChartGroups(
            registered,
            options,
          );
          const chartsForRestore = documentGroups.flatMap(
            (group) => group.charts,
          );
          if (chartsForRestore.length === 0) {
            throw new Error("The report is not ready to export yet.");
          }
          const captureFn = await resolveCapture(capture);
          const prepareElement = await resolvePrepareElement();
          const build = await resolveHtml(buildHtml);
          try {
            downloadFile(
              await build(
                documentGroups.map((group) => ({
                  title: group.title,
                  charts: toCaptureSources(
                    group.charts,
                    captureFn,
                    prepareElement,
                  ),
                })),
                documentTitle,
              ),
              getHtmlFilename(),
            );
          } finally {
            await restoreChartExportViews(chartsForRestore);
          }
        },
        null,
        "html",
      );
    },
    [buildHtml, capture, downloadFile, getHtmlFilename, listCharts, runCapture],
  );

  const clearExportError = useCallback(() => {
    setExportError(null);
  }, []);

  const api = useMemo<ChartExportApi>(
    () => ({
      downloadChart,
      downloadAll,
      registryVersion,
      getRegisteredChartIds,
      downloadPdf,
      downloadHtml,
      downloadingChartId,
      exportingFormat,
      exportLoadingLabel: exportingFormat
        ? EXPORT_LOADING_LABELS[exportingFormat]
        : null,
      isExportingAll: exportingFormat !== null,
      isBusy: downloadingChartId !== null || exportingFormat !== null,
      exportError,
      clearExportError,
    }),
    [
      clearExportError,
      downloadAll,
      downloadChart,
      downloadHtml,
      downloadPdf,
      getRegisteredChartIds,
      registryVersion,
      downloadingChartId,
      exportError,
      exportingFormat,
    ],
  );

  return (
    <ChartExportRegistryContext.Provider value={registry}>
      <ChartExportApiContext.Provider value={api}>
        {children}
      </ChartExportApiContext.Provider>
    </ChartExportRegistryContext.Provider>
  );
};

ChartExportProvider.displayName = "ChartExportProvider";
