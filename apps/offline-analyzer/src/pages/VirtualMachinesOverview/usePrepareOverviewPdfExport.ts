import {
  REPORT_TAB_PDF_CHART_IDS,
  waitForChartExportPaint,
} from "@openshift-migration-advisor/shared-components";
import { useCallback, useEffect, useRef } from "react";

export type OverviewPdfExportPrefetch = {
  applications: boolean;
  appliances: boolean;
};

type PdfExportSession = {
  chartIds: string[];
  prefetch: OverviewPdfExportPrefetch;
  resolve: () => void;
};

/**
 * Waits for Applications / Appliances queries after a PDF export requests tab
 * snapshots that are not mounted on the active tab.
 */
export function usePrepareOverviewPdfExport(options: {
  applicationsFetching: boolean;
  appliancesFetching?: boolean;
}) {
  const { applicationsFetching, appliancesFetching = false } = options;
  const sessionRef = useRef<PdfExportSession | null>(null);

  const tryResolvePendingSession = useCallback(() => {
    const session = sessionRef.current;
    if (!session) {
      return;
    }

    const needsApplications = session.chartIds.includes(
      REPORT_TAB_PDF_CHART_IDS.applications,
    );
    const needsAppliances = session.chartIds.includes(
      REPORT_TAB_PDF_CHART_IDS.appliances,
    );

    if (needsApplications && !session.prefetch.applications) {
      return;
    }
    if (needsAppliances && !session.prefetch.appliances) {
      return;
    }

    const appsReady = !needsApplications || !applicationsFetching;
    const appliancesReady = !needsAppliances || !appliancesFetching;
    if (!appsReady || !appliancesReady) {
      return;
    }

    const sessionToResolve = session;
    sessionRef.current = null;
    void (async () => {
      await waitForChartExportPaint();
      sessionToResolve.resolve();
    })();
  }, [applicationsFetching, appliancesFetching]);

  const preparePdfExport = useCallback(
    (chartIds: string[], prefetch: OverviewPdfExportPrefetch) => {
      return new Promise<void>((resolve) => {
        sessionRef.current = { chartIds, prefetch, resolve };
        tryResolvePendingSession();
      });
    },
    [tryResolvePendingSession],
  );

  useEffect(() => {
    tryResolvePendingSession();
  }, [tryResolvePendingSession]);

  return { preparePdfExport };
}
